import path from "node:path";
import { unzipSync } from "fflate";
import type { AssetFormat } from "@/lib/identidad/types";

/**
 * Validación de los archivos de identidad: logos y plantillas.
 * El formato se decide por el contenido (magic bytes), y además debe coincidir
 * con la extensión del nombre y, si viene, con el tipo MIME declarado.
 */

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const MAX_TEMPLATE_BYTES = 10 * 1024 * 1024;
/** Límite de lo que se descomprime de un .docx (protección contra zip bombs). */
export const MAX_DOCX_UNCOMPRESSED = 60 * 1024 * 1024;
const MAX_DOCX_ENTRIES = 2000;

export const FORMAT_MIME: Record<AssetFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
};

const FORMAT_EXTENSIONS: Record<AssetFormat, string[]> = {
  png: [".png"],
  jpeg: [".jpg", ".jpeg"],
  svg: [".svg"],
  docx: [".docx"],
  pdf: [".pdf"],
};

const DECLARED_MIME_OK: Record<AssetFormat, string[]> = {
  png: ["image/png"],
  jpeg: ["image/jpeg", "image/pjpeg"],
  svg: ["image/svg+xml"],
  docx: [FORMAT_MIME.docx, "application/zip", "application/x-zip-compressed"],
  pdf: ["application/pdf"],
};

export function formatExtension(format: AssetFormat) {
  return FORMAT_EXTENSIONS[format][0];
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

/** Lista las entradas del ZIP sin descomprimirlas. Devuelve null si no es un ZIP legible. */
export function zipEntryNames(bytes: Uint8Array): string[] | null {
  if (!startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return null;
  const names: string[] = [];
  try {
    unzipSync(bytes, {
      filter: (file) => {
        names.push(file.name);
        return false;
      },
    });
  } catch {
    return null;
  }
  return names;
}

/**
 * Descomprime un .docx con límites de tamaño y número de entradas.
 * Lanza si el archivo no es un ZIP válido o excede los límites.
 */
export function unzipDocx(bytes: Uint8Array): Record<string, Uint8Array> {
  let total = 0;
  let count = 0;
  let overflow = false;
  const files = unzipSync(bytes, {
    filter: (file) => {
      count += 1;
      total += file.originalSize;
      if (count > MAX_DOCX_ENTRIES || total > MAX_DOCX_UNCOMPRESSED) overflow = true;
      return !overflow;
    },
  });
  if (overflow) throw new Error("El documento Word es demasiado grande al descomprimirlo.");
  return files;
}

function isDocx(bytes: Uint8Array) {
  const names = zipEntryNames(bytes);
  if (!names) return false;
  return names.includes("[Content_Types].xml") && names.includes("word/document.xml");
}

function looksLikeSvg(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 4096)).toString("utf8").replace(/^﻿/, "");
  // Prólogo opcional (<?xml ?>, comentarios) y luego la raíz <svg.
  const stripped = head
    .replace(/^\s*<\?xml[^>]*\?>/i, "")
    .replace(/^(\s*<!--[\s\S]*?-->)*/g, "")
    .trimStart();
  return /^<svg[\s>]/i.test(stripped) || /^<!DOCTYPE\s+svg/i.test(stripped);
}

/** Detecta el formato real por magic bytes / contenido. */
export function detectFormat(input: Uint8Array | Buffer): AssetFormat | null {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 4) return null;
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return isDocx(bytes) ? "docx" : null;
  if (looksLikeSvg(bytes)) return "svg";
  return null;
}

/**
 * Motivo por el que un SVG no es seguro, o null si se acepta.
 * Se rechaza (no se intenta «limpiar»): scripts, manejadores on*, foreignObject,
 * javascript:/data: no-imagen, referencias externas, entidades/DOCTYPE, CSS con
 * @import o url() externos, y elementos que embeben otros documentos.
 */
export function unsafeSvgReason(bytes: Uint8Array | Buffer): string | null {
  const text = Buffer.from(bytes).toString("utf8");
  if (/\0/.test(text)) return "El SVG contiene bytes no válidos.";
  const lower = text.toLowerCase();
  if (/<!doctype|<!entity/.test(lower)) return "El SVG declara un DOCTYPE o entidades XML.";
  if (/<\?xml-stylesheet/.test(lower)) return "El SVG enlaza hojas de estilo externas.";
  if (/<\s*script\b/.test(lower)) return "El SVG contiene scripts.";
  if (/<\s*foreignobject\b/.test(lower)) return "El SVG contiene foreignObject.";
  if (/<\s*(iframe|embed|object|audio|video|canvas|html|body|form|input|button|textarea|handler|listener)\b/.test(lower)) {
    return "El SVG contiene elementos no permitidos.";
  }
  if (/[\s"'/]on[a-z]+\s*=/.test(lower)) return "El SVG contiene manejadores de eventos (on…).";
  if (/javascript\s*:|vbscript\s*:|livescript\s*:/.test(lower)) return "El SVG contiene enlaces javascript:.";
  // Entidades numéricas o escapes que podrían disfrazar «javascript:» u otros esquemas.
  if (/&#x?0*(?:58|3a|106|6a);?/i.test(text)) return "El SVG contiene caracteres codificados sospechosos.";
  if (/@import/.test(lower)) return "El SVG importa CSS externo.";
  for (const match of lower.matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/g)) {
    if (!match[2].trim().startsWith("#")) return "El SVG referencia recursos externos en url().";
  }
  for (const match of lower.matchAll(/\b(?:xlink:)?href\s*=\s*(["'])([\s\S]*?)\1/g)) {
    const target = match[2].trim();
    if (target.startsWith("#")) continue;
    if (/^data:image\/(png|jpe?g|gif);base64,[a-z0-9+/=\s]*$/.test(target)) continue;
    return "El SVG contiene enlaces o imágenes externas.";
  }
  if (/<\s*(a|use|image|set|animate)\b[^>]*\bhref\s*=\s*[^"'\s>]/.test(lower)) return "El SVG contiene enlaces sin comillas.";
  if (/<\s*(set|animate)\b[^>]*attributename\s*=\s*["']?(?:xlink:)?href/.test(lower)) {
    return "El SVG anima enlaces.";
  }
  return null;
}

export type FileCheck =
  | { ok: true; format: AssetFormat; mime: string; bytes: Buffer }
  | { ok: false; error: string; status: 400 | 413 };

/**
 * Valida un archivo subido contra los formatos permitidos para su uso.
 * Comprueba tamaño, extensión, MIME declarado y contenido real.
 */
export function checkUpload(
  input: { name: string; type?: string; bytes: Buffer },
  allowed: readonly AssetFormat[],
  maxBytes: number,
): FileCheck {
  const { bytes } = input;
  const maxLabel = `${Math.round(maxBytes / (1024 * 1024))} MB`;
  if (!bytes.length) return { ok: false, error: "El archivo está vacío.", status: 400 };
  if (bytes.length > maxBytes) return { ok: false, error: `El archivo supera el tamaño máximo de ${maxLabel}.`, status: 413 };
  const ext = path.extname(input.name || "").toLowerCase();
  const allowedLabel = allowed.map((format) => format.toUpperCase().replace("JPEG", "JPG")).join(", ");
  const extFormat = allowed.find((format) => FORMAT_EXTENSIONS[format].includes(ext));
  if (!extFormat) return { ok: false, error: `Tipo de archivo no permitido. Use ${allowedLabel}.`, status: 400 };
  const detected = detectFormat(bytes);
  if (!detected || detected !== extFormat) {
    return {
      ok: false,
      error: `El contenido del archivo no corresponde a un ${extFormat.toUpperCase().replace("JPEG", "JPG")} válido.`,
      status: 400,
    };
  }
  const declared = (input.type ?? "").toLowerCase().split(";")[0].trim();
  if (declared && declared !== "application/octet-stream" && !DECLARED_MIME_OK[detected].includes(declared)) {
    return { ok: false, error: "El tipo MIME declarado no coincide con el contenido del archivo.", status: 400 };
  }
  if (detected === "svg") {
    const reason = unsafeSvgReason(bytes);
    if (reason) return { ok: false, error: `${reason} Suba un SVG simple o un PNG.`, status: 400 };
  }
  return { ok: true, format: detected, mime: FORMAT_MIME[detected], bytes };
}

/** Dimensiones en píxeles de un PNG o JPEG (null si no se pueden leer). */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]) && bytes.length >= 24) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (startsWith(bytes, [0xff, 0xd8])) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = bytes[offset + 1];
      const length = (bytes[offset + 2] << 8) + bytes[offset + 3];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: (bytes[offset + 5] << 8) + bytes[offset + 6], width: (bytes[offset + 7] << 8) + bytes[offset + 8] };
      }
      offset += 2 + length;
    }
  }
  return null;
}

/** Nombre de archivo seguro para Content-Disposition. */
export function safeDownloadName(name: string) {
  const clean = name.replace(/[^\w.\-]+/g, "_").replace(/^_+|_+$/g, "");
  return clean.slice(0, 120) || "archivo";
}
