#!/usr/bin/env node
// Genera storage/downloads/lexia-chrome-extension.zip desde chrome-extension/.
// Se ejecuta antes de `next build` y `next dev` (ver package.json).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EXTENSION_ZIP_NAME, buildExtensionZip } from "../src/lib/extension/zip.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

try {
  const { zip, version, files } = await buildExtensionZip(root);
  const outDir = path.join(root, "storage", "downloads");
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, EXTENSION_ZIP_NAME), zip);
  console.log(`Extensión de Chrome v${version}: ${files.length} archivos -> storage/downloads/${EXTENSION_ZIP_NAME} (${zip.length} bytes)`);
} catch (error) {
  console.error("No se pudo generar el .zip de la extensión:", error instanceof Error ? error.message : error);
  process.exit(1);
}
