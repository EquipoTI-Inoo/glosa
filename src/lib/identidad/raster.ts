import { imageSize } from "@/lib/identidad/files";
import type { AssetFormat } from "@/lib/identidad/types";

export type DocxImage = { data: Buffer; type: "png" | "jpg"; width: number; height: number };

/**
 * Imagen apta para Word: PNG/JPEG tal cual; SVG rasterizado a PNG con sharp
 * (incluido con Next). Si sharp no está disponible devuelve null y el membrete
 * se genera solo con texto.
 */
export async function toDocxImage(bytes: Buffer, format: AssetFormat): Promise<DocxImage | null> {
  if (format === "png" || format === "jpeg") {
    const size = imageSize(bytes);
    if (!size || !size.width || !size.height) return null;
    return { data: bytes, type: format === "png" ? "png" : "jpg", ...size };
  }
  if (format !== "svg") return null;
  try {
    const sharp = (await import("sharp")).default;
    // El SVG ya pasó el filtro de seguridad; sharp (librsvg) no ejecuta scripts ni carga recursos externos.
    const png = await sharp(bytes, { density: 192, limitInputPixels: 40_000_000 }).resize({ height: 240, withoutEnlargement: false }).png().toBuffer();
    const size = imageSize(png);
    return size ? { data: png, type: "png", ...size } : null;
  } catch {
    return null;
  }
}
