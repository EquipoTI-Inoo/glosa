/**
 * Utilidades mínimas para leer y reescribir partes OOXML (WordprocessingML) sin
 * un parser DOM: se recorren las etiquetas respetando el anidamiento, de modo que
 * párrafos con cuadros de texto, tablas anidadas o controles de contenido no
 * rompen la estructura.
 */

export type XmlElement = { name: string; start: number; end: number };

// Etiqueta con atributos entre comillas (pueden contener «>»), comentario o instrucción.
const TAG = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([A-Za-z_][\w.:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;

/** Elementos de primer nivel dentro de un fragmento XML. */
export function topLevelElements(xml: string): XmlElement[] {
  const out: XmlElement[] = [];
  let depth = 0;
  let current: { name: string; start: number } | null = null;
  const re = new RegExp(TAG.source, "g");
  for (let match = re.exec(xml); match; match = re.exec(xml)) {
    const [whole, closing, name, , selfClosing] = match;
    if (!name) continue; // comentario o instrucción
    if (closing) {
      depth -= 1;
      if (depth === 0 && current) {
        out.push({ name: current.name, start: current.start, end: match.index + whole.length });
        current = null;
      }
      if (depth < 0) throw new Error("XML mal formado en el documento Word.");
    } else if (selfClosing) {
      if (depth === 0) out.push({ name, start: match.index, end: match.index + whole.length });
    } else {
      if (depth === 0) current = { name, start: match.index };
      depth += 1;
    }
  }
  if (depth !== 0) throw new Error("XML mal formado en el documento Word.");
  return out;
}

/** Contenido entre la etiqueta de apertura y la de cierre de la primera aparición de `tag`. */
export function innerOf(xml: string, tag: string): { open: number; innerStart: number; innerEnd: number; close: number } | null {
  const openMatch = new RegExp(`<${tag}(?:\\s(?:[^>"']|"[^"]*"|'[^']*')*)?>`).exec(xml);
  if (!openMatch) return null;
  const innerStart = openMatch.index + openMatch[0].length;
  const closeTag = `</${tag}>`;
  const close = xml.lastIndexOf(closeTag);
  if (close < innerStart) return null;
  return { open: openMatch.index, innerStart, innerEnd: close, close: close + closeTag.length };
}

export function decodeXmlText(value: string) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

/** Texto visible de un fragmento (concatena los w:t). */
export function plainText(xml: string) {
  let text = "";
  for (const match of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)) text += decodeXmlText(match[1]);
  return text;
}

export function attr(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name.replace(":", "\\:")}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

/** Quita atributos de espacios de nombres opcionales (w14, w15…) que la parte destino podría no declarar. */
export function stripOptionalNamespaces(xml: string) {
  return xml.replace(/\s(?:w14|w15|w16[a-z]*|wp14|w10)[:][\w-]+="[^"]*"/g, "");
}

export type Relationship = { id: string; type: string; target: string; external: boolean };

export function parseRelationships(xml: string | undefined): Relationship[] {
  if (!xml) return [];
  const out: Relationship[] = [];
  for (const match of xml.matchAll(/<Relationship\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/g)) {
    const tag = match[1];
    out.push({
      id: attr(` ${tag}`, "Id") ?? "",
      type: attr(` ${tag}`, "Type") ?? "",
      target: attr(` ${tag}`, "Target") ?? "",
      external: (attr(` ${tag}`, "TargetMode") ?? "").toLowerCase() === "external",
    });
  }
  return out;
}

/** Resuelve el destino de una relación respecto de la carpeta de la parte (p. ej. word/). */
export function resolvePartPath(baseDir: string, target: string) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = `${baseDir}/${target}`.split("/");
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(part);
  }
  return stack.join("/");
}

export function relsPathFor(partPath: string) {
  const index = partPath.lastIndexOf("/");
  const dir = index >= 0 ? partPath.slice(0, index) : "";
  const file = index >= 0 ? partPath.slice(index + 1) : partPath;
  return `${dir ? `${dir}/` : ""}_rels/${file}.rels`;
}

export function dirOf(partPath: string) {
  const index = partPath.lastIndexOf("/");
  return index >= 0 ? partPath.slice(0, index) : "";
}
