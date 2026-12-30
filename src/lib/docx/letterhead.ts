import { strFromU8, strToU8, zipSync, type Zippable } from "fflate";
import { detectFormat, FORMAT_MIME, unzipDocx } from "@/lib/identidad/files";
import { escapeHtml, escapeXml, fillPlaceholders, type PlaceholderValues } from "@/lib/identidad/placeholders";
import {
  attr,
  dirOf,
  innerOf,
  parseRelationships,
  plainText,
  relsPathFor,
  resolvePartPath,
  stripOptionalNamespaces,
  topLevelElements,
} from "@/lib/docx/ooxml";

/**
 * Hoja membretada en .docx: el archivo subido es la base. Se conserva todo lo
 * suyo (encabezados, pies, estilos, imágenes, secciones, márgenes, tema…) y solo
 * se inserta el contenido del documento en el cuerpo:
 *  - si el cuerpo tiene un párrafo con {{contenido}}, ese párrafo se reemplaza;
 *  - si no, el contenido se agrega al final del cuerpo (antes de la sección final).
 * Los campos {{estudio}}, {{ruc}}… del encabezado, pie y cuerpo de la base se
 * reemplazan cuando están escritos de corrido (sin cambios de formato dentro).
 */

const MAIN_DOC = "word/document.xml";
const REL_NUMBERING = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering";
const REL_STYLES = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles";
const NUMBERING_CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml";

type Parts = Record<string, Uint8Array>;

function read(parts: Parts, name: string) {
  const data = parts[name];
  return data ? strFromU8(data) : undefined;
}

function write(parts: Parts, name: string, xml: string) {
  parts[name] = strToU8(xml);
}

/** Ruta del documento principal según _rels/.rels (normalmente word/document.xml). */
function mainDocumentPath(parts: Parts) {
  const rels = parseRelationships(read(parts, "_rels/.rels"));
  const office = rels.find((rel) => rel.type.endsWith("/officeDocument"));
  return office ? resolvePartPath("", office.target) : MAIN_DOC;
}

function bodyParts(documentXml: string) {
  const body = innerOf(documentXml, "w:body");
  if (!body) throw new Error("El documento Word no tiene cuerpo (w:body).");
  const inner = documentXml.slice(body.innerStart, body.innerEnd);
  const blocks = topLevelElements(inner);
  const last = blocks[blocks.length - 1];
  const sectPr = last && last.name === "w:sectPr" ? inner.slice(last.start, last.end) : "";
  const contentBlocks = (sectPr ? blocks.slice(0, -1) : blocks).map((block) => inner.slice(block.start, block.end));
  return { body, inner, blocks: contentBlocks, sectPr };
}

function maxIdIn(xml: string, pattern: RegExp) {
  let max = 0;
  for (const match of xml.matchAll(pattern)) max = Math.max(max, Number(match[1]) || 0);
  return max;
}

/**
 * Copia en la base las listas usadas por el contenido, con ids nuevos, y
 * devuelve el contenido con los w:numId reescritos.
 */
function mergeNumbering(base: Parts, baseDocPath: string, content: Parts, contentXml: string) {
  const used = new Set([...contentXml.matchAll(/<w:numId w:val="(\d+)"\s*\/>/g)].map((match) => match[1]));
  if (!used.size) return contentXml;
  const contentNumbering = read(content, "word/numbering.xml");
  if (!contentNumbering) return contentXml;

  const baseRelsPath = relsPathFor(baseDocPath);
  const baseRelsXml = read(base, baseRelsPath) ?? "";
  const rels = parseRelationships(baseRelsXml);
  const numberingRel = rels.find((rel) => rel.type === REL_NUMBERING);
  const baseDir = dirOf(baseDocPath);

  if (!numberingRel) {
    // La base no tiene listas: se agrega la numeración del contenido completa.
    const target = "numbering.xml";
    const partPath = resolvePartPath(baseDir, target);
    write(base, partPath, contentNumbering);
    const nextId = `rIdLexia${maxIdIn(baseRelsXml, /Id="rIdLexia(\d+)"/g) + 1}`;
    const relTag = `<Relationship Id="${nextId}" Type="${REL_NUMBERING}" Target="${target}"/>`;
    const relsXml = baseRelsXml.includes("</Relationships>")
      ? baseRelsXml.replace("</Relationships>", `${relTag}</Relationships>`)
      : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relTag}</Relationships>`;
    write(base, baseRelsPath, relsXml);
    const types = read(base, "[Content_Types].xml") ?? "";
    if (!types.includes(`PartName="/${partPath}"`)) {
      write(
        base,
        "[Content_Types].xml",
        types.replace("</Types>", `<Override PartName="/${partPath}" ContentType="${NUMBERING_CT}"/></Types>`),
      );
    }
    return contentXml;
  }

  const numberingPath = resolvePartPath(baseDir, numberingRel.target);
  const baseNumbering = read(base, numberingPath);
  if (!baseNumbering) return contentXml;
  const root = innerOf(baseNumbering, "w:numbering");
  const contentRoot = innerOf(contentNumbering, "w:numbering");
  if (!root || !contentRoot) return contentXml;

  const contentInner = contentNumbering.slice(contentRoot.innerStart, contentRoot.innerEnd);
  const contentElements = topLevelElements(contentInner).map((el) => ({ ...el, xml: contentInner.slice(el.start, el.end) }));
  const abstracts = new Map<string, string>();
  const nums = new Map<string, { abstractId: string; xml: string }>();
  for (const el of contentElements) {
    if (el.name === "w:abstractNum") {
      const id = attr(el.xml.slice(0, el.xml.indexOf(">")), "w:abstractNumId");
      if (id) abstracts.set(id, el.xml);
    } else if (el.name === "w:num") {
      const id = attr(el.xml.slice(0, el.xml.indexOf(">")), "w:numId");
      const abstractId = /<w:abstractNumId w:val="(\d+)"/.exec(el.xml)?.[1];
      if (id && abstractId) nums.set(id, { abstractId, xml: el.xml });
    }
  }

  let nextAbstract = maxIdIn(baseNumbering, /w:abstractNumId="(\d+)"/g) + 1;
  let nextNum = maxIdIn(baseNumbering, /w:numId="(\d+)"/g) + 1;
  const abstractMap = new Map<string, string>();
  const numMap = new Map<string, string>();
  const newAbstracts: string[] = [];
  const newNums: string[] = [];
  for (const oldNum of used) {
    const num = nums.get(oldNum);
    if (!num) continue;
    let newAbstract = abstractMap.get(num.abstractId);
    if (!newAbstract) {
      const source = abstracts.get(num.abstractId);
      if (!source) continue;
      newAbstract = String(nextAbstract++);
      abstractMap.set(num.abstractId, newAbstract);
      newAbstracts.push(
        stripOptionalNamespaces(source)
          .replace(/w:abstractNumId="\d+"/, `w:abstractNumId="${newAbstract}"`)
          .replace(/<w:nsid w:val="[^"]*"\s*\/>/, ""),
      );
    }
    const newNum = String(nextNum++);
    numMap.set(oldNum, newNum);
    newNums.push(
      stripOptionalNamespaces(num.xml)
        .replace(/w:numId="\d+"/, `w:numId="${newNum}"`)
        .replace(/<w:abstractNumId w:val="\d+"/, `<w:abstractNumId w:val="${newAbstract}"`),
    );
  }

  // El esquema exige: todos los w:abstractNum, luego los w:num, y al final w:numIdMacAtCleanup.
  const inner = baseNumbering.slice(root.innerStart, root.innerEnd);
  const elements = topLevelElements(inner);
  const firstNum = elements.find((el) => el.name === "w:num" || el.name === "w:numIdMacAtCleanup");
  const lastNum = [...elements].reverse().find((el) => el.name === "w:num");
  const abstractAt = firstNum ? firstNum.start : inner.length;
  let numAt = lastNum ? lastNum.end : abstractAt;
  const cleanup = elements.find((el) => el.name === "w:numIdMacAtCleanup");
  if (!lastNum && cleanup) numAt = cleanup.start;
  const abstractXml = newAbstracts.join("");
  const numXml = newNums.join("");
  const merged =
    inner.slice(0, abstractAt) + abstractXml + inner.slice(abstractAt, numAt) + numXml + inner.slice(numAt);
  write(base, numberingPath, baseNumbering.slice(0, root.innerStart) + merged + baseNumbering.slice(root.innerEnd));

  return contentXml.replace(/<w:numId w:val="(\d+)"\s*\/>/g, (whole, id: string) => {
    const mapped = numMap.get(id);
    return mapped ? `<w:numId w:val="${mapped}"/>` : whole;
  });
}

/** Agrega a la base los estilos que el contenido usa y la base no tiene (con sus dependencias). */
function mergeStyles(base: Parts, baseDocPath: string, content: Parts, contentXml: string) {
  const rels = parseRelationships(read(base, relsPathFor(baseDocPath)));
  const stylesRel = rels.find((rel) => rel.type === REL_STYLES);
  if (!stylesRel) return;
  const stylesPath = resolvePartPath(dirOf(baseDocPath), stylesRel.target);
  const baseStyles = read(base, stylesPath);
  const contentStyles = read(content, "word/styles.xml");
  if (!baseStyles || !contentStyles) return;

  const baseIds = new Set([...baseStyles.matchAll(/w:styleId="([^"]+)"/g)].map((match) => match[1]));
  const contentMap = new Map<string, string>();
  const contentRoot = innerOf(contentStyles, "w:styles");
  if (!contentRoot) return;
  const contentInner = contentStyles.slice(contentRoot.innerStart, contentRoot.innerEnd);
  for (const el of topLevelElements(contentInner)) {
    if (el.name !== "w:style") continue;
    const xml = contentInner.slice(el.start, el.end);
    const id = attr(xml.slice(0, xml.indexOf(">")), "w:styleId");
    if (id) contentMap.set(id, xml);
  }

  const pending = [...contentXml.matchAll(/<w:(?:pStyle|rStyle|tblStyle) w:val="([^"]+)"/g)].map((match) => match[1]);
  const added: string[] = [];
  const seen = new Set<string>();
  while (pending.length) {
    const id = pending.shift()!;
    if (seen.has(id) || baseIds.has(id)) continue;
    seen.add(id);
    const xml = contentMap.get(id);
    if (!xml) continue;
    added.push(stripOptionalNamespaces(xml));
    for (const dep of xml.matchAll(/<w:(?:basedOn|next|link) w:val="([^"]+)"/g)) pending.push(dep[1]);
  }
  if (!added.length) return;
  write(base, stylesPath, baseStyles.replace("</w:styles>", `${added.join("")}</w:styles>`));
}

/** Partes de encabezado y pie del paquete. */
function headerFooterParts(parts: Parts) {
  return Object.keys(parts).filter((name) => /^word\/(header|footer)\d*\.xml$/.test(name));
}

/**
 * Inserta el cuerpo de `contentDocx` (generado por LexIA) en la hoja membretada `baseDocx`.
 */
export function mergeIntoLetterhead(baseDocx: Uint8Array, contentDocx: Uint8Array, values: PlaceholderValues): Uint8Array {
  const base = unzipDocx(baseDocx);
  const content = unzipDocx(contentDocx);
  const baseDocPath = mainDocumentPath(base);
  const baseDocument = read(base, baseDocPath);
  const contentDocument = read(content, MAIN_DOC);
  if (!baseDocument || !contentDocument) throw new Error("La hoja membretada no es un documento Word válido.");

  const fromContent = bodyParts(contentDocument);
  let contentXml = stripOptionalNamespaces(fromContent.blocks.join(""));
  if (/\sr:(?:id|embed|link)="/.test(contentXml)) {
    throw new Error("El contenido exportado incluye recursos no soportados en la hoja membretada.");
  }
  contentXml = mergeNumbering(base, baseDocPath, content, contentXml);
  mergeStyles(base, baseDocPath, content, contentXml);

  const fill = (xml: string) => fillPlaceholders(xml, values, escapeXml);
  const fromBase = bodyParts(baseDocument);
  const markerIndex = fromBase.blocks.findIndex((block) => /\{\{\s*contenido\s*\}\}/i.test(plainText(block)));
  const blocks = fromBase.blocks.map(fill);
  if (markerIndex >= 0) blocks.splice(markerIndex, 1, contentXml);
  else blocks.push(contentXml);
  const nextBody = blocks.join("") + fromBase.sectPr;
  write(
    base,
    baseDocPath,
    baseDocument.slice(0, fromBase.body.innerStart) + nextBody + baseDocument.slice(fromBase.body.innerEnd),
  );

  for (const part of headerFooterParts(base)) {
    const xml = read(base, part);
    if (xml && xml.includes("{{")) write(base, part, fill(xml));
  }

  // [Content_Types].xml primero, como hace Word.
  const ordered: Zippable = {};
  if (base["[Content_Types].xml"]) ordered["[Content_Types].xml"] = base["[Content_Types].xml"];
  for (const [name, data] of Object.entries(base)) {
    if (name !== "[Content_Types].xml") ordered[name] = data;
  }
  return zipSync(ordered, { level: 6 });
}

// ─── Vista previa (HTML aproximado del encabezado y pie) ───────────────────

export type LetterheadPreview = { headerHtml: string; footerHtml: string };

const EMU_PER_PX = 9525;
const ALIGN: Record<string, string> = { center: "center", right: "right", end: "right", both: "justify", left: "left", start: "left" };

type PartContext = { parts: Parts; rels: Map<string, string>; dir: string };

function imageHtml(ctx: PartContext, xml: string) {
  const relId = /<a:blip\b[^>]*r:embed="([^"]+)"/.exec(xml)?.[1] ?? /<v:imagedata\b[^>]*r:id="([^"]+)"/.exec(xml)?.[1];
  if (!relId) return "";
  const target = ctx.rels.get(relId);
  if (!target) return "";
  const data = ctx.parts[resolvePartPath(ctx.dir, target)];
  if (!data) return "";
  const format = detectFormat(data);
  if (format !== "png" && format !== "jpeg") return "";
  const cx = Number(/<wp:extent cx="(\d+)"/.exec(xml)?.[1] ?? 0);
  const width = cx ? Math.max(8, Math.min(700, Math.round(cx / EMU_PER_PX))) : 160;
  const b64 = Buffer.from(data).toString("base64");
  return `<img src="data:${FORMAT_MIME[format]};base64,${b64}" alt="" style="width:${width}px;max-width:100%;height:auto;display:inline-block" />`;
}

function runsHtml(ctx: PartContext, paragraph: string) {
  const images: string[] = [];
  const withTokens = paragraph.replace(/<w:drawing>[\s\S]*?<\/w:drawing>|<w:pict>[\s\S]*?<\/w:pict>/g, (block) => {
    images.push(imageHtml(ctx, block));
    const boxText = plainText(block);
    if (boxText) images[images.length - 1] += `<span>${escapeHtml(boxText)}</span>`;
    return `<w:lexiaImg n="${images.length - 1}"/>`;
  });
  let html = "";
  for (const run of withTokens.matchAll(/<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g)) {
    const body = run[1];
    const bold = /<w:b(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(body);
    const italic = /<w:i(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(body);
    const color = /<w:color w:val="([0-9A-Fa-f]{6})"/.exec(body)?.[1];
    const size = Number(/<w:sz w:val="(\d+)"/.exec(body)?.[1] ?? 0);
    let text = "";
    for (const token of body.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>|<w:lexiaImg n="(\d+)"\/>/g)) {
      if (token[0].startsWith("<w:t")) text += escapeHtml(plainText(token[0]));
      else if (token[0].startsWith("<w:tab")) text += "&emsp;";
      else if (token[0].startsWith("<w:br")) text += "<br />";
      else text += images[Number(token[2])] ?? "";
    }
    if (!text) continue;
    const style = [
      bold ? "font-weight:700" : "",
      italic ? "font-style:italic" : "",
      color && color.toUpperCase() !== "000000" ? `color:#${color}` : "",
      size >= 8 && size <= 96 ? `font-size:${size / 2}pt` : "",
    ]
      .filter(Boolean)
      .join(";");
    html += style ? `<span style="${style}">${text}</span>` : text;
  }
  return html;
}

function blocksHtml(ctx: PartContext, xml: string, depth = 0): string {
  if (depth > 6) return "";
  let html = "";
  for (const el of topLevelElements(xml)) {
    const chunk = xml.slice(el.start, el.end);
    if (el.name === "w:p") {
      const jc = /<w:jc w:val="([a-z]+)"/.exec(chunk.slice(0, chunk.indexOf("</w:pPr>") + 1 || 0))?.[1];
      const align = jc ? ALIGN[jc] : undefined;
      const inner = runsHtml(ctx, chunk);
      html += `<p${align ? ` style="text-align:${align}"` : ""}>${inner || "&nbsp;"}</p>`;
    } else if (el.name === "w:tbl") {
      const tbl = innerOf(chunk, "w:tbl");
      if (!tbl) continue;
      const tblInner = chunk.slice(tbl.innerStart, tbl.innerEnd);
      let rows = "";
      for (const row of topLevelElements(tblInner)) {
        if (row.name !== "w:tr") continue;
        const rowXml = tblInner.slice(row.start, row.end);
        const rowInner = rowXml.slice(rowXml.indexOf(">") + 1, rowXml.lastIndexOf("</w:tr>"));
        let cells = "";
        for (const cell of topLevelElements(rowInner)) {
          if (cell.name !== "w:tc") continue;
          const cellXml = rowInner.slice(cell.start, cell.end);
          const cellInner = cellXml.slice(cellXml.indexOf(">") + 1, cellXml.lastIndexOf("</w:tc>"));
          cells += `<td>${blocksHtml(ctx, cellInner, depth + 1)}</td>`;
        }
        rows += `<tr>${cells}</tr>`;
      }
      html += `<table>${rows}</table>`;
    } else if (el.name === "w:sdt") {
      const sdt = innerOf(chunk, "w:sdtContent");
      if (sdt) html += blocksHtml(ctx, chunk.slice(sdt.innerStart, sdt.innerEnd), depth + 1);
    }
  }
  return html;
}

function partHtml(parts: Parts, partPath: string | undefined, rootTag: "w:hdr" | "w:ftr", values: PlaceholderValues) {
  if (!partPath) return "";
  const xml = read(parts, partPath);
  if (!xml) return "";
  const root = innerOf(xml, rootTag);
  if (!root) return "";
  const rels = new Map(
    parseRelationships(read(parts, relsPathFor(partPath)))
      .filter((rel) => !rel.external)
      .map((rel) => [rel.id, rel.target]),
  );
  const inner = fillPlaceholders(xml.slice(root.innerStart, root.innerEnd), values, escapeXml);
  return blocksHtml({ parts, rels, dir: dirOf(partPath) }, inner);
}

/** HTML aproximado del encabezado y pie principales de una hoja membretada .docx. */
export function letterheadPreview(docx: Uint8Array, values: PlaceholderValues = {}): LetterheadPreview {
  const parts = unzipDocx(docx);
  const docPath = mainDocumentPath(parts);
  const documentXml = read(parts, docPath) ?? "";
  const rels = parseRelationships(read(parts, relsPathFor(docPath)));
  const { sectPr } = bodyParts(documentXml);
  const pick = (kind: "header" | "footer") => {
    const refs = [...sectPr.matchAll(new RegExp(`<w:${kind}Reference\\b[^>]*/>`, "g"))].map((match) => match[0]);
    const ref = refs.find((tag) => attr(tag, "w:type") === "default") ?? refs.find((tag) => attr(tag, "w:type") === "first") ?? refs[0];
    const relId = ref ? attr(ref, "r:id") : null;
    const rel = relId ? rels.find((item) => item.id === relId) : rels.find((item) => item.type.endsWith(`/${kind}`));
    return rel ? resolvePartPath(dirOf(docPath), rel.target) : undefined;
  };
  return {
    headerHtml: partHtml(parts, pick("header"), "w:hdr", values),
    footerHtml: partHtml(parts, pick("footer"), "w:ftr", values),
  };
}
