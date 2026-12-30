import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { deflateRawSync } from "node:zlib";

/**
 * Empaqueta chrome-extension/ en un .zip sin dependencias externas.
 * Solo incluye los archivos que la extensión necesita para funcionar
 * (lista blanca por extensión y carpetas), nunca archivos de desarrollo,
 * ocultos ni mapas de código.
 */

export const EXTENSION_DIR_NAME = "chrome-extension";
export const EXTENSION_ZIP_NAME = "lexia-chrome-extension.zip";
/** Carpeta raíz dentro del .zip: al descomprimir queda lexia-chrome-extension/. */
export const EXTENSION_ZIP_ROOT = "lexia-chrome-extension";

const ALLOWED_EXTENSIONS = new Set([".json", ".js", ".html", ".css", ".png", ".svg", ".md"]);
const EXCLUDED_NAMES = new Set(["node_modules", "tests", "test", "__tests__", "coverage", "src-dev"]);

function isAllowed(name: string) {
  if (name.startsWith(".")) return false;
  if (EXCLUDED_NAMES.has(name)) return false;
  if (/\.(map|log|ts|tsx)$/i.test(name)) return false;
  return true;
}

async function collect(dir: string, prefix: string, out: { name: string; file: string }[]) {
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (!isAllowed(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await collect(full, rel, out);
    } else if (entry.isFile() && ALLOWED_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push({ name: rel, file: full });
    }
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date) {
  const year = Math.max(1980, date.getFullYear());
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

export type ZipEntry = { name: string; data: Buffer; mtime?: Date };

/** Crea un .zip (deflate) con los contenidos dados. */
export function createZip(entries: ZipEntry[]) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const compressed = deflateRawSync(entry.data, { level: 9 });
    const crc = crc32(entry.data);
    const { time, day } = dosDateTime(entry.mtime ?? new Date(Date.UTC(2026, 0, 1)));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // nombres en UTF-8
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(entry.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + compressed.length;
  }
  const centralSize = centrals.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

/** Lee chrome-extension/ y devuelve el .zip y la versión del manifest. */
export async function buildExtensionZip(root = process.cwd()) {
  const dir = path.join(root, EXTENSION_DIR_NAME);
  const files: { name: string; file: string }[] = [];
  await collect(dir, "", files);
  if (!files.some((f) => f.name === "manifest.json")) {
    throw new Error("No se encontró chrome-extension/manifest.json.");
  }
  const entries: ZipEntry[] = [];
  for (const f of files) {
    const info = await stat(f.file);
    entries.push({ name: `${EXTENSION_ZIP_ROOT}/${f.name}`, data: await readFile(f.file), mtime: info.mtime });
  }
  const manifest = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8")) as { version?: string };
  return { zip: createZip(entries), version: manifest.version ?? "", files: files.map((f) => f.name) };
}
