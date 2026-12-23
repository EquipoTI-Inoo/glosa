export function textToHtml(text: string) {
  const escaped = text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return escaped
    .split(/\n{2,}/)
    .map((block) => {
      const withCitations = block
        .replace(/\n/g, "<br>")
        .replace(/\[(\d+)\]/g, '<span data-citation="true" class="cite">[$1]</span>');
      return `<p>${withCitations || "<br>"}</p>`;
    })
    .join("");
}

export function htmlToPlainText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|h3|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string) {
  const words = text.trim().match(/[\p{L}\p{N}]+/gu);
  return words?.length ?? 0;
}
