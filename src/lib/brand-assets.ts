/**
 * Versión de los assets de marca (logos, favicons, OG) que viven en /public con nombre fijo.
 * /public se sirve con cache-control de 7 días, así que al recolorear un asset sin cambiarle
 * el nombre el navegador sigue mostrando el anterior. Sube este valor cada vez que se
 * regeneren o recoloreen los archivos de /public/brand o /public/og.
 */
export const BRAND_ASSET_VERSION = "2026-12-29-noche";

/** Ruta pública con query de versión para forzar la descarga del asset de marca vigente. */
export function brandAsset(path: string) {
  return `${path}${path.includes("?") ? "&" : "?"}v=${BRAND_ASSET_VERSION}`;
}
