/**
 * Saneador por lista blanca para el HTML que produce mammoth al convertir un
 * .docx. Solo deja etiquetas de texto/tablas/listas, enlaces http(s)/mailto e
 * imágenes embebidas PNG/JPEG/GIF en base64. Todo lo demás se descarta.
 */

const ALLOWED = new Set([
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "sup", "sub",
  "ul", "ol", "li", "table", "thead", "tbody", "tr", "td", "th", "br", "a", "img", "blockquote",
]);
const VOID = new Set(["br", "img"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|svg|math|template|noscript|textarea|title)\b[\s\S]*?<\/\1\s*>/gi;

function attrValue(attrs: string, name: string) {
  const match = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  if (!match) return null;
  return (match[2] ?? match[3] ?? match[4] ?? "").replace(/&amp;/g, "&");
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function sanitizeDocHtml(html: string): string {
  const withoutDangerous = html.replace(/<!--[\s\S]*?-->/g, "").replace(DROP_WITH_CONTENT, "");
  return withoutDangerous.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|<|>/g, (whole, rawTag: string | undefined, attrs: string = "") => {
    if (!rawTag) return whole === "<" ? "&lt;" : "&gt;";
    const tag = rawTag.toLowerCase();
    if (!ALLOWED.has(tag)) return "";
    if (whole.startsWith("</")) return VOID.has(tag) ? "" : `</${tag}>`;
    if (tag === "a") {
      const href = attrValue(attrs, "href")?.trim() ?? "";
      const safe = /^(https?:\/\/|mailto:)[^\s"'<>]*$/i.test(href) ? href : "";
      return safe ? `<a href="${escapeAttr(safe)}" rel="noopener noreferrer nofollow" target="_blank">` : "<a>";
    }
    if (tag === "img") {
      const src = attrValue(attrs, "src")?.trim() ?? "";
      if (!/^data:image\/(png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(src)) return "";
      const alt = attrValue(attrs, "alt") ?? "";
      return `<img src="${src}" alt="${escapeAttr(alt)}" />`;
    }
    if (tag === "td" || tag === "th") {
      const colspan = Number(attrValue(attrs, "colspan"));
      const rowspan = Number(attrValue(attrs, "rowspan"));
      const extra = [
        Number.isInteger(colspan) && colspan > 1 && colspan < 50 ? ` colspan="${colspan}"` : "",
        Number.isInteger(rowspan) && rowspan > 1 && rowspan < 200 ? ` rowspan="${rowspan}"` : "",
      ].join("");
      return `<${tag}${extra}>`;
    }
    return VOID.has(tag) ? `<${tag} />` : `<${tag}>`;
  });
}
