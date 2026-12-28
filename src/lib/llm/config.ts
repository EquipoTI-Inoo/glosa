/**
 * Configuración del proveedor LLM leída del entorno, saneada y con avisos de servidor.
 *
 * Las variables suelen copiarse a mano a paneles de hosting; es habitual que lleguen
 * con espacios o comillas ("sk-ant-…"). Si se envían tal cual, la API responde 401.
 * Aquí se limpian una sola vez y todas las llamadas reales usan los valores limpios.
 *
 * Nunca se registran llaves: los avisos solo indican qué variable falta o es inválida.
 */

export type LlmProvider = "mock" | "openai" | "anthropic";

const VALID_PROVIDERS = ["auto", "mock", "openai", "anthropic"] as const;

/** Quita espacios y comillas accidentales al inicio/fin de una variable de entorno. */
export function cleanEnvValue(value: string | undefined | null): string {
  if (!value) return "";
  return value
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

export function envValue(name: string): string {
  return cleanEnvValue(process.env[name]);
}

export function anthropicApiKey() {
  return envValue("ANTHROPIC_API_KEY");
}

export function openaiApiKey() {
  return envValue("OPENAI_API_KEY");
}

export const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";

export function openaiModel() {
  return envValue("OPENAI_MODEL") || DEFAULT_OPENAI_MODEL;
}

/** Valor de LLM_PROVIDER limpio y en minúsculas ("" si no está definido). */
export function configuredProvider() {
  return envValue("LLM_PROVIDER").toLowerCase();
}

// ---------- Avisos de servidor (una vez por mensaje) ----------

const warned = new Set<string>();

/** console.warn deduplicado: evita repetir el mismo aviso de configuración en cada request. */
export function warnOnce(key: string, message: string) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[LexIA LLM] ${message}`);
}

/** Solo para tests. */
export function resetLlmWarnings() {
  warned.clear();
}

export type ProviderResolution = {
  provider: LlmProvider;
  /** Valor de LLM_PROVIDER tras limpiar ("" si estaba vacío). */
  configured: string;
  /** Motivo legible si se cayó a mock o se ignoró el valor configurado. */
  warning?: string;
};

function autoProvider(): LlmProvider {
  if (anthropicApiKey()) return "anthropic";
  if (openaiApiKey()) return "openai";
  return "mock";
}

/** Resuelve el proveedor sin efectos secundarios (útil para tests y diagnósticos). */
export function resolveProviderDetails(): ProviderResolution {
  const configured = configuredProvider();

  if (configured === "mock") return { provider: "mock", configured };

  if (configured === "anthropic") {
    if (anthropicApiKey()) return { provider: "anthropic", configured };
    const fallback = autoProvider();
    return {
      provider: fallback,
      configured,
      warning: `LLM_PROVIDER=anthropic pero falta ANTHROPIC_API_KEY; se usa ${fallback === "mock" ? "el motor de demostración" : fallback}.`,
    };
  }

  if (configured === "openai") {
    if (openaiApiKey()) return { provider: "openai", configured };
    const fallback = autoProvider();
    return {
      provider: fallback,
      configured,
      warning: `LLM_PROVIDER=openai pero falta OPENAI_API_KEY; se usa ${fallback === "mock" ? "el motor de demostración" : fallback}.`,
    };
  }

  const provider = autoProvider();
  const invalid = configured !== "" && !(VALID_PROVIDERS as readonly string[]).includes(configured);
  if (invalid) {
    return {
      provider,
      configured,
      warning: `LLM_PROVIDER tiene un valor no reconocido (use auto, anthropic, openai o mock); se aplica la lógica auto → ${provider}.`,
    };
  }
  if (provider === "mock") {
    return {
      provider,
      configured,
      warning: "No hay ANTHROPIC_API_KEY ni OPENAI_API_KEY; Alexia usa el motor de demostración.",
    };
  }
  return { provider, configured };
}

/** Proveedor efectivo. Avisa una sola vez si la configuración obliga a un fallback. */
export function resolveLlmProvider(): LlmProvider {
  const resolution = resolveProviderDetails();
  if (resolution.warning) warnOnce(`provider:${resolution.configured}:${resolution.provider}`, resolution.warning);
  return resolution.provider;
}

/** El proveedor remoto está habilitado (no se forzó mock) y existe la llave indicada. */
export function canUseProvider(provider: Exclude<LlmProvider, "mock">) {
  const configured = configuredProvider();
  if (configured === "mock") return false;
  return provider === "anthropic" ? Boolean(anthropicApiKey()) : Boolean(openaiApiKey());
}

// ---------- Errores HTTP / red ----------

export class LlmHttpError extends Error {
  constructor(
    readonly provider: Exclude<LlmProvider, "mock">,
    readonly status: number,
    readonly detail: string,
  ) {
    super(`${provider === "anthropic" ? "Anthropic" : "OpenAI"} respondió ${status}${detail ? `: ${detail}` : ""}`);
    this.name = "LlmHttpError";
  }
}

/** Oculta cualquier cosa que parezca una llave antes de registrar texto de un proveedor. */
export function redactSecrets(text: string) {
  return text
    .replace(/sk-[A-Za-z0-9_-]{6,}/g, "sk-***")
    .replace(/(api[_-]?key["'\s:=]+)[^\s"',}]+/gi, "$1***")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer ***");
}

/** Extrae un mensaje corto del cuerpo de error (JSON de Anthropic/OpenAI o texto plano). */
export function errorExcerpt(body: string, max = 200) {
  let message = body;
  try {
    const parsed = JSON.parse(body) as { error?: { message?: unknown; type?: unknown } | string; message?: unknown };
    if (typeof parsed.error === "string") message = parsed.error;
    else if (parsed.error && typeof parsed.error.message === "string") message = parsed.error.message;
    else if (typeof parsed.message === "string") message = parsed.message;
  } catch {
    /* texto plano */
  }
  const clean = redactSecrets(message.replace(/\s+/g, " ").trim());
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

export async function httpErrorFrom(provider: Exclude<LlmProvider, "mock">, response: Response) {
  let body = "";
  try {
    body = await response.text();
  } catch {
    /* sin cuerpo */
  }
  const error = new LlmHttpError(provider, response.status, errorExcerpt(body));
  console.error(`[LexIA LLM] ${error.message}`);
  return error;
}

export function isTimeoutError(error: unknown) {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

/** Registra un fallo de red/timeout (los HTTP ya se registran en httpErrorFrom). */
export function logNetworkError(provider: Exclude<LlmProvider, "mock">, error: unknown, timeoutMs: number) {
  if (error instanceof LlmHttpError) return;
  const name = provider === "anthropic" ? "Anthropic" : "OpenAI";
  if (isTimeoutError(error)) {
    console.error(`[LexIA LLM] ${name} no respondió en ${timeoutMs} ms (timeout).`);
  } else {
    const message = error instanceof Error ? redactSecrets(error.message) : "error desconocido";
    console.error(`[LexIA LLM] Falló la llamada a ${name}: ${message}`);
  }
}

/** Mensaje corto y seguro para logs cuando se cae al motor de demostración. */
export function describeError(error: unknown) {
  if (error instanceof Error) return redactSecrets(error.message).slice(0, 240);
  return "error desconocido";
}
