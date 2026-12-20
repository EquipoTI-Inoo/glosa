import mammoth from "mammoth";
import { extractText } from "unpdf";

const TEXT_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/x-markdown",
]);

export async function extractDocumentText(file: {
  name: string;
  type: string;
  buffer: Buffer;
}) {
  const name = file.name.toLowerCase();

  if (TEXT_TYPES.has(file.type) || name.endsWith(".txt") || name.endsWith(".md")) {
    return file.buffer.toString("utf8");
  }

  if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value.trim();
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const { text } = await extractText(new Uint8Array(file.buffer), {
      mergePages: true,
    });
    return (Array.isArray(text) ? text.join("\n") : text).trim();
  }

  throw new Error("Formato no soportado. Use .txt, .md, .pdf o .docx.");
}
