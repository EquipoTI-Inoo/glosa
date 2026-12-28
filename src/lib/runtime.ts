/**
 * Configuración de entorno validada en tiempo de ejecución.
 *
 * Las validaciones estrictas (AUTH_SECRET, DATABASE_URL) se aplican solo cuando
 * el servidor atiende peticiones en producción. Durante `next build`
 * (NEXT_PHASE === "phase-production-build") no se exige nada, para que el build
 * compile sin secretos ni base de datos.
 */

export const DEV_AUTH_SECRET = "lexia-dev-auth-secret";
export const MIN_AUTH_SECRET_LENGTH = 32;

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export function isBuildPhase() {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Producción real atendiendo peticiones (no la fase de build). */
export function isProductionRuntime() {
  return isProduction() && !isBuildPhase();
}

function flag(name: string) {
  return process.env[name]?.trim().toLowerCase() === "true";
}

/** Modo demo: solo con LEXIA_DEMO_MODE=true y fuera de producción. */
export function isDemoMode() {
  return flag("LEXIA_DEMO_MODE") && !isProduction();
}

export function isMemoryModeAllowed() {
  return flag("LEXIA_ALLOW_MEMORY_MODE");
}

export function authSecret() {
  const secret = process.env.AUTH_SECRET?.trim() ?? "";
  if (isProductionRuntime()) {
    if (!secret || secret === DEV_AUTH_SECRET) {
      throw new ConfigError(
        "AUTH_SECRET es obligatorio en producción. Configure un valor aleatorio de al menos 32 caracteres (por ejemplo: openssl rand -hex 32).",
      );
    }
    if (secret.length < MIN_AUTH_SECRET_LENGTH) {
      throw new ConfigError(`AUTH_SECRET debe tener al menos ${MIN_AUTH_SECRET_LENGTH} caracteres en producción.`);
    }
    return secret;
  }
  return secret || DEV_AUTH_SECRET;
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * Lanza un error claro si producción no tiene DATABASE_URL y no se permitió
 * explícitamente el modo en memoria.
 */
export function assertStorageConfigured() {
  if (isDatabaseConfigured()) return;
  if (isProductionRuntime() && !isMemoryModeAllowed()) {
    throw new ConfigError(
      "DATABASE_URL es obligatorio en producción. Si de verdad quiere el modo en memoria (los datos se pierden al reiniciar), defina LEXIA_ALLOW_MEMORY_MODE=true.",
    );
  }
}

/** Valida toda la configuración crítica al arrancar el servidor. */
export function validateRuntimeConfig() {
  if (!isProductionRuntime()) return;
  authSecret();
  assertStorageConfigured();
}
