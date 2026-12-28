/**
 * Se ejecuta una vez al arrancar el servidor de Next (no durante `next build`).
 * En producción falla al inicio si falta AUTH_SECRET o DATABASE_URL, en lugar
 * de quedar expuesto con valores por defecto.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { validateRuntimeConfig } = await import("@/lib/runtime");
  validateRuntimeConfig();
}
