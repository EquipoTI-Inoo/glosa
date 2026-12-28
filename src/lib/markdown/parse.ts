/**
 * Parser de Markdown mínimo y seguro para las respuestas de Alexia.
 *
 * Produce un árbol de nodos (sin HTML): la vista lo convierte en elementos React,
 * así que el contenido nunca se inyecta como HTML y no hay riesgo de XSS.
 * Cubre lo que devuelve el modelo: encabezados, negritas, cursivas, listas,
 * citas, código en línea y en bloque, tablas, separadores, enlaces, citas [n]
 * y menciones de rutas internas de LexIA (/fuentes, /casos/mat-0142…).
 */

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "del"; children: InlineNode[] }
  | { type: "code"; value: string }
  | { type: "link"; href: string; internal: boolean; children: InlineNode[] }
  | { type: "cite"; n: number }
  | { type: "break" };

export type BlockNode =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: InlineNode[] }
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; start: number; items: InlineNode[][] }
  | { type: "code"; lang: string; value: string }
  | { type: "blockquote"; children: BlockNode[] }
  | { type: "table"; header: InlineNode[][]; align: Array<"left" | "center" | "right" | null>; rows: InlineNode[][][] }
  | { type: "hr" };

/** Módulos de LexIA que se convierten en enlaces cuando Alexia los menciona. */
export const INTERNAL_ROUTES = [
  "inicio",
  "chat",
  "fuentes",
  "jurisprudencia",
  "plazos",
  "redactor",
  "revisor",
  "casos",
  "clientes",
  "agenda",
  "equipo-ia",
  "biblioteca",
  "herramientas",
  "asistente-documental",
  "reuniones",
  "cronologia",
  "analytics",
  "horas",
  "playbook",
  "due-diligence",
  "usuarios",
] as const;

const ROUTE_ALT = [...INTERNAL_ROUTES].sort((a, b) => b.length - a.length).join("|");
/** /ruta o /ruta/segmento (p. ej. /casos/mat-0142), sin formar parte de una URL o de otra ruta. */
const ROUTE_SOURCE = `(?<![\\w/.:@-])\\/(?:${ROUTE_ALT})(?:\\/[A-Za-z0-9_-]+)?(?![\\w/-])`;
const ROUTE_EXACT = new RegExp(`^${ROUTE_SOURCE}$`);

export function isInternalRoute(value: string) {
  return ROUTE_EXACT.test(value.trim());
}

/** Solo se permiten enlaces http(s), mailto o rutas internas relativas (nunca javascript:, data:, //host). */
export function safeHref(raw: string): { href: string; internal: boolean } | null {
  const href = raw.trim();
  if (/^\/(?!\/)[^\s]*$/.test(href)) return { href, internal: true };
  if (/^https?:\/\/[^\s]+$/i.test(href)) return { href, internal: false };
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(href)) return { href, internal: false };
  return null;
}

const INLINE_RE = new RegExp(
  [
    "(`[^`\\n]+`)", // 1 código
    "(\\*\\*[^\\n]+?\\*\\*|(?<![\\w])__[^\\n]+?__(?![\\w]))", // 2 negrita
    "(~~[^~\\n]+~~)", // 3 tachado
    "((?<![\\w*])\\*(?![\\s*])[^*\\n]+?(?<!\\s)\\*(?![\\w*])|(?<![\\w_])_(?![\\s_])[^_\\n]+?(?<!\\s)_(?![\\w_]))", // 4 cursiva
    "(\\[[^\\]\\n]+\\]\\([^)\\s]+\\))", // 5 enlace markdown
    "(\\[\\d{1,3}\\])", // 6 cita numerada
    "(https?:\\/\\/[^\\s<>()\\[\\]]+[^\\s<>()\\[\\].,;:!?])", // 7 URL
    `(${ROUTE_SOURCE})`, // 8 ruta interna
  ].join("|"),
  "g",
);

export function parseInline(text: string, depth = 0): InlineNode[] {
  const nodes: InlineNode[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const last = nodes[nodes.length - 1];
    if (last?.type === "text") last.value += value;
    else nodes.push({ type: "text", value });
  };
  if (depth > 6) {
    pushText(text);
    return nodes;
  }
  let cursor = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const index = match.index ?? 0;
    pushText(text.slice(cursor, index));
    cursor = index + match[0].length;
    const [whole, code, strong, del, em, link, cite, url, route] = match;
    if (code) {
      const value = code.slice(1, -1);
      if (isInternalRoute(value)) {
        nodes.push({ type: "link", href: value.trim(), internal: true, children: [{ type: "code", value }] });
      } else {
        nodes.push({ type: "code", value });
      }
    } else if (strong) {
      nodes.push({ type: "strong", children: parseInline(strong.slice(2, -2), depth + 1) });
    } else if (del) {
      nodes.push({ type: "del", children: parseInline(del.slice(2, -2), depth + 1) });
    } else if (em) {
      nodes.push({ type: "em", children: parseInline(em.slice(1, -1), depth + 1) });
    } else if (link) {
      const parts = link.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const target = parts ? safeHref(parts[2]) : null;
      if (parts && target) {
        nodes.push({ type: "link", href: target.href, internal: target.internal, children: parseInline(parts[1], depth + 1) });
      } else {
        pushText(parts ? parts[1] : whole);
      }
    } else if (cite) {
      nodes.push({ type: "cite", n: Number(cite.slice(1, -1)) });
    } else if (url) {
      nodes.push({ type: "link", href: url, internal: false, children: [{ type: "text", value: url }] });
    } else if (route) {
      nodes.push({ type: "link", href: route, internal: true, children: [{ type: "text", value: route }] });
    } else {
      pushText(whole);
    }
  }
  pushText(text.slice(cursor));
  return nodes;
}

function inlineWithBreaks(lines: string[]): InlineNode[] {
  const out: InlineNode[] = [];
  lines.forEach((line, index) => {
    if (index > 0) out.push({ type: "break" });
    out.push(...parseInline(line.trim()));
  });
  return out;
}

const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
const HR_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+-]*)\s*$/;
const UL_RE = /^\s*[-*+•]\s+(.*)$/;
const OL_RE = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const QUOTE_RE = /^\s{0,3}>\s?(.*)$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function splitRow(line: string) {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|") && !row.endsWith("\\|")) row = row.slice(0, -1);
  return row.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, "|").trim());
}

function isTableStart(lines: string[], index: number) {
  const line = lines[index];
  const next = lines[index + 1];
  return Boolean(line && next && line.includes("|") && TABLE_SEP_RE.test(next) && splitRow(line).length >= 2);
}

function startsBlock(lines: string[], index: number) {
  const line = lines[index];
  return (
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    FENCE_RE.test(line) ||
    UL_RE.test(line) ||
    OL_RE.test(line) ||
    QUOTE_RE.test(line) ||
    isTableStart(lines, index)
  );
}

export function parseMarkdown(source: string, depth = 0): BlockNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = line.match(FENCE_RE);
    if (fence) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !new RegExp(`^\\s{0,3}${fence[1][0]}{${fence[1].length},}\\s*$`).test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1; // cierre (o fin del texto)
      blocks.push({ type: "code", lang: fence[2] ?? "", value: body.join("\n") });
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6,
        children: parseInline(heading[2]),
      });
      i += 1;
      continue;
    }

    if (HR_RE.test(line)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    if (isTableStart(lines, i)) {
      const header = splitRow(line);
      const align = splitRow(lines[i + 1]).map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        return left && right ? "center" : right ? "right" : left ? "left" : null;
      });
      i += 2;
      const rows: InlineNode[][][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        const cells = splitRow(lines[i]);
        rows.push(header.map((_, col) => parseInline(cells[col] ?? "")));
        i += 1;
      }
      blocks.push({ type: "table", header: header.map((cell) => parseInline(cell)), align, rows });
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        body.push(lines[i].match(QUOTE_RE)?.[1] ?? "");
        i += 1;
      }
      blocks.push({
        type: "blockquote",
        children: depth < 4 ? parseMarkdown(body.join("\n"), depth + 1) : [{ type: "paragraph", children: inlineWithBreaks(body) }],
      });
      continue;
    }

    const ordered = line.match(OL_RE);
    if (ordered || UL_RE.test(line)) {
      const isOrdered = Boolean(ordered);
      const itemRe = isOrdered ? OL_RE : UL_RE;
      const items: string[][] = [];
      while (i < lines.length) {
        const current = lines[i];
        const match = current.match(itemRe);
        if (match) {
          items.push([isOrdered ? match[2] : match[1]]);
          i += 1;
          continue;
        }
        // Continuación de un elemento (línea sangrada que no abre otro bloque).
        if (current.trim() && /^\s{2,}/.test(current) && items.length && !startsBlock(lines, i)) {
          items[items.length - 1].push(current.trim());
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({
        type: "list",
        ordered: isOrdered,
        start: isOrdered ? Number(ordered?.[1] ?? 1) : 1,
        items: items.map((item) => inlineWithBreaks(item)),
      });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && (paragraph.length === 0 || !startsBlock(lines, i))) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", children: inlineWithBreaks(paragraph) });
  }
  return blocks;
}

/** Texto plano de un árbol (útil para pruebas y lectores de pantalla). */
export function inlineText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
        case "code":
          return node.value;
        case "cite":
          return `[${node.n}]`;
        case "break":
          return "\n";
        default:
          return inlineText(node.children);
      }
    })
    .join("");
}
