import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_BYTES = MAX_UPLOAD_BYTES;

function insideDir(dir: string, target: string) {
  return target.startsWith(dir + path.sep);
}

/** Borra un archivo guardado (p. ej. si falló el registro en la base). No lanza. */
export async function removeStoredFile(storedName: string) {
  if (!storedName || storedName.includes("..") || storedName.includes("/") || storedName.includes("\\")) return;
  const dir = storageDir();
  const target = path.resolve(dir, storedName);
  if (!insideDir(dir, target)) return;
  await unlink(target).catch(() => undefined);
}
const ALLOWED_EXT = new Set([".pdf", ".docx", ".doc", ".txt", ".md", ".png", ".jpg", ".jpeg"]);
const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "image/png",
  "image/jpeg",
  "application/octet-stream",
]);

export function storageDir() {
  return path.resolve(process.cwd(), process.env.STORAGE_DIR?.trim() || "./storage/uploads");
}

export function validateUpload(file: File) {
  if (file.size <= 0) return "El archivo está vacío.";
  if (file.size > MAX_BYTES) return "El archivo supera el tamaño máximo de 15 MB.";
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) return "Tipo de archivo no permitido. Use PDF, DOCX, TXT, MD, PNG o JPG.";
  if (file.type && !ALLOWED_MIME.has(file.type)) {
    return "El tipo MIME del archivo no está permitido.";
  }
  return null;
}

export async function saveUpload(file: File) {
  const ext = path.extname(file.name).toLowerCase();
  const storedName = `${randomUUID()}${ext}`;
  const dir = storageDir();
  await mkdir(dir, { recursive: true });
  const target = path.resolve(dir, storedName);
  if (!insideDir(dir, target)) {
    throw new Error("Ruta de almacenamiento inválida.");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(target, buffer);
  return { storedName, size: buffer.length, buffer };
}

/** Guarda bytes ya validados con una extensión fija (uuid + ext). Nunca usa el nombre del usuario. */
export async function saveBytes(bytes: Buffer, ext: string) {
  if (!/^\.[a-z0-9]{2,5}$/.test(ext)) throw new Error("Extensión de archivo inválida.");
  const storedName = `${randomUUID()}${ext}`;
  const dir = storageDir();
  await mkdir(dir, { recursive: true });
  const target = path.resolve(dir, storedName);
  if (!insideDir(dir, target)) {
    throw new Error("Ruta de almacenamiento inválida.");
  }
  await writeFile(target, bytes);
  return { storedName, size: bytes.length };
}

export async function readStoredFile(storedName: string) {
  if (!storedName || storedName.includes("..") || storedName.includes("/") || storedName.includes("\\")) {
    throw new Error("Nombre de archivo inválido.");
  }
  const dir = storageDir();
  const target = path.resolve(dir, storedName);
  if (!insideDir(dir, target)) {
    throw new Error("Ruta de almacenamiento inválida.");
  }
  return readFile(target);
}
