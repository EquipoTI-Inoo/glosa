import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_ANTHROPIC_MODEL,
  LLM_TIMEOUT_MS,
  anthropicModel,
  callAnthropicMessages,
  estimateCostUsd,
  extractText,
  haikuModel,
} from "../src/lib/llm/anthropic";
import { alexiaPlatformContext } from "../src/lib/llm/prompt";
import {
  anthropicApiKey,
  cleanEnvValue,
  errorExcerpt,
  openaiApiKey,
  openaiModel,
  redactSecrets,
  resetLlmWarnings,
  resolveProviderDetails,
} from "../src/lib/llm/config";
import { CHAT_MAX_TOKENS, resolveProvider, runAgent, systemPrompt } from "../src/lib/llm/remote";
import { analyzeMeetingSmart } from "../src/lib/meetings/analyze";
import { reviewDocument } from "../src/lib/review/remote";

const FAKE_ANTHROPIC = "sk-ant-test-0000000000";
const FAKE_OPENAI = "sk-test-openai-000000";

function clearLlmEnv() {
  for (const name of ["LLM_PROVIDER", "ANTHROPIC_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_MODEL", "ANTHROPIC_HAIKU_MODEL", "OPENAI_MODEL"]) {
    vi.stubEnv(name, "");
  }
}

beforeEach(() => {
  clearLlmEnv();
  resetLlmWarnings();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("cleanEnvValue", () => {
  it("quita espacios y comillas accidentales", () => {
    expect(cleanEnvValue('  "sk-ant-abc"  ')).toBe("sk-ant-abc");
    expect(cleanEnvValue("'anthropic'")).toBe("anthropic");
    expect(cleanEnvValue(' " openai " ')).toBe("openai");
    expect(cleanEnvValue("valor\n")).toBe("valor");
    expect(cleanEnvValue(undefined)).toBe("");
    expect(cleanEnvValue('""')).toBe("");
  });

  it("aplica la limpieza a llaves y modelos", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", ` "${FAKE_ANTHROPIC}" `);
    vi.stubEnv("OPENAI_API_KEY", `'${FAKE_OPENAI}'\n`);
    vi.stubEnv("ANTHROPIC_MODEL", ' "claude-x" ');
    vi.stubEnv("ANTHROPIC_HAIKU_MODEL", "'claude-h'");
    vi.stubEnv("OPENAI_MODEL", " gpt-y ");
    expect(anthropicApiKey()).toBe(FAKE_ANTHROPIC);
    expect(openaiApiKey()).toBe(FAKE_OPENAI);
    expect(anthropicModel()).toBe("claude-x");
    expect(haikuModel()).toBe("claude-h");
    expect(openaiModel()).toBe("gpt-y");
  });

  it("usa modelos por defecto si la variable queda vacía tras limpiar", () => {
    vi.stubEnv("ANTHROPIC_MODEL", '  ""  ');
    vi.stubEnv("OPENAI_MODEL", "");
    expect(anthropicModel()).toBe("claude-opus-5-6");
    expect(DEFAULT_ANTHROPIC_MODEL).toBe("claude-opus-5-6");
    expect(openaiModel()).toBe("gpt-4.1-mini");
  });
});

describe("resolveProvider", () => {
  it("auto/vacío: anthropic → openai → mock", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(resolveProvider()).toBe("mock");
    vi.stubEnv("OPENAI_API_KEY", FAKE_OPENAI);
    expect(resolveProvider()).toBe("openai");
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    expect(resolveProvider()).toBe("anthropic");
    vi.stubEnv("LLM_PROVIDER", "auto");
    expect(resolveProvider()).toBe("anthropic");
  });

  it("acepta LLM_PROVIDER con comillas, espacios o mayúsculas", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    vi.stubEnv("OPENAI_API_KEY", FAKE_OPENAI);
    vi.stubEnv("LLM_PROVIDER", ' "OpenAI" ');
    expect(resolveProvider()).toBe("openai");
    vi.stubEnv("LLM_PROVIDER", "'MOCK'");
    expect(resolveProvider()).toBe("mock");
  });

  it("una llave que solo son comillas/espacios cuenta como ausente", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", '  ""  ');
    expect(resolveProvider()).toBe("mock");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toMatch(/ANTHROPIC_API_KEY/);
  });

  it("proveedor explícito sin llave cae a la lógica auto", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("LLM_PROVIDER", "openai");
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    const details = resolveProviderDetails();
    expect(details.provider).toBe("anthropic");
    expect(details.warning).toMatch(/OPENAI_API_KEY/);
  });

  it("valor inválido aplica auto y avisa una sola vez, sin imprimir llaves", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("LLM_PROVIDER", "claude");
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    expect(resolveProvider()).toBe("anthropic");
    expect(resolveProvider()).toBe("anthropic");
    expect(resolveProvider()).toBe("anthropic");
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).toMatch(/LLM_PROVIDER/);
    expect(logged).not.toContain(FAKE_ANTHROPIC);
  });
});

describe("llamadas reales y fallback", () => {
  it("Anthropic recibe la llave y el modelo ya limpios", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", ` "${FAKE_ANTHROPIC}" `);
    vi.stubEnv("ANTHROPIC_MODEL", "'claude-x'");
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ content: [{ type: "text", text: "hola" }], model: "claude-x" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await callAnthropicMessages({ model: anthropicModel(), system: "s", messages: [{ role: "user", content: "x" }], maxTokens: 10 });
    expect(result.text).toBe("hola");
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe(FAKE_ANTHROPIC);
    expect(JSON.parse(String(init.body)).model).toBe("claude-x");
  });

  it("OpenAI recibe Bearer y modelo limpios", async () => {
    vi.stubEnv("LLM_PROVIDER", "openai");
    vi.stubEnv("OPENAI_API_KEY", `  '${FAKE_OPENAI}'`);
    vi.stubEnv("OPENAI_MODEL", ' "gpt-y" ');
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: "Respuesta [1]" } }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await runAgent({ message: "plazo de apelación" });
    expect(result.provider).toBe("openai");
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${FAKE_OPENAI}`);
    expect(JSON.parse(String(init.body)).model).toBe("gpt-y");
  });

  it("error HTTP: registra status y extracto, sin la llave, y cae al motor de demostración", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }), {
          status: 401,
        }),
      ),
    );
    const result = await runAgent({ message: "plazo de apelación" });
    expect(result.provider).toBe("mock");
    expect(result.content).toMatch(/motor de demostración/);
    const logged = error.mock.calls.flat().join(" ");
    expect(logged).toMatch(/401/);
    expect(logged).toMatch(/invalid x-api-key/);
    expect(logged).toMatch(/motor de demostración/);
    expect(logged).not.toContain(FAKE_ANTHROPIC);
  });

  it("timeout: registra el timeout y cae al motor de demostración", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation timed out.", "TimeoutError");
      }),
    );
    const result = await runAgent({ message: "hola" });
    expect(result.provider).toBe("mock");
    expect(error.mock.calls.flat().join(" ")).toMatch(/timeout/);
  });
});

describe("compatibilidad con Claude Opus 5.6", () => {
  function anthropicFetch(content: unknown[]) {
    return vi.fn(async () =>
      new Response(
        JSON.stringify({ content, model: "claude-opus-5-6", usage: { input_tokens: 10, output_tokens: 20 } }),
        { status: 200 },
      ),
    );
  }

  function sentBodies(fetchMock: ReturnType<typeof vi.fn>) {
    return fetchMock.mock.calls.map((call) => JSON.parse(String((call as unknown as [string, RequestInit])[1].body)));
  }

  it("el chat usa claude-opus-5-6 por defecto, max_tokens ≥ 8192 y no envía temperature/top_p/top_k", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    const fetchMock = anthropicFetch([{ type: "text", text: "Respuesta" }]);
    vi.stubGlobal("fetch", fetchMock);
    const result = await runAgent({ message: "plazo de apelación" });
    expect(result.provider).toBe("anthropic");
    const [body] = sentBodies(fetchMock);
    expect(body.model).toBe("claude-opus-5-6");
    expect(body.max_tokens).toBeGreaterThanOrEqual(8192);
    expect(CHAT_MAX_TOKENS).toBeGreaterThanOrEqual(8192);
    for (const key of ["temperature", "top_p", "top_k"]) expect(body).not.toHaveProperty(key);
  });

  it("reuniones y revisor tampoco envían parámetros de muestreo y usan max_tokens amplios", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    const fetchMock = anthropicFetch([{ type: "text", text: "{}" }]);
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await analyzeMeetingSmart("Asistentes: Ana y Luis. Acuerdo: enviar contrato el viernes.");
    await reviewDocument("CONTRATO. Cláusula primera: el arrendatario pagará una penalidad ilimitada.");
    const bodies = sentBodies(fetchMock);
    expect(bodies.length).toBeGreaterThanOrEqual(2);
    for (const body of bodies) {
      for (const key of ["temperature", "top_p", "top_k"]) expect(body).not.toHaveProperty(key);
      expect(body.max_tokens).toBeGreaterThanOrEqual(8192);
      expect(body.system).toMatch(/Revisor y redline/);
    }
  });

  it("concatena todos los bloques text e ignora thinking", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", FAKE_ANTHROPIC);
    vi.stubGlobal(
      "fetch",
      anthropicFetch([
        { type: "thinking", thinking: "razonamiento interno", signature: "x" },
        { type: "text", text: "Primera parte. " },
        { type: "redacted_thinking", data: "zzz" },
        { type: "text", text: "Segunda parte." },
      ]),
    );
    const result = await callAnthropicMessages({ model: anthropicModel(), system: "s", messages: [{ role: "user", content: "x" }], maxTokens: 4096 });
    expect(result.text).toBe("Primera parte. Segunda parte.");
    expect(result.text).not.toContain("razonamiento");
    expect(extractText(null)).toBe("");
    expect(extractText([{ type: "thinking", thinking: "solo" }])).toBe("");
  });

  it("timeout de 60 s y tarifa de Opus 5.6 (4 / 20 US$ por MTok)", () => {
    expect(LLM_TIMEOUT_MS).toBe(60000);
    expect(estimateCostUsd("claude-opus-5-6", { inputTokens: 1_000_000, outputTokens: 1_000_000 })).toBe(24);
  });
});

describe("prompt de Alexia", () => {
  it("incluye los módulos visibles de la plataforma, dominio peruano y fecha en Lima", () => {
    const prompt = systemPrompt("2026-12-28");
    for (const name of [
      "Inicio",
      "Clientes",
      "Casos",
      "Redactor",
      "Agenda",
      "Radar de plazos",
      "Jurisprudencia y normas",
      "Fuentes",
      "Notas y reuniones",
      "Equipo IA",
      "Revisor y redline",
      "Biblioteca virtual",
      "Asistente documental",
    ]) {
      expect(prompt).toContain(name);
    }
    expect(prompt).toContain("Hoy es 2026-12-28 (America/Lima)");
    expect(prompt).toMatch(/La IA propone y el abogado decide/);
    expect(prompt).toMatch(/No afirmes haber/);
    expect(prompt).toMatch(/días hábiles/);
    expect(prompt).toMatch(/feriados nacionales/);
    expect(prompt).toMatch(/nunca inventes normas/i);
    expect(prompt).toMatch(/procesal civil/);
    expect(prompt).toMatch(/tributario/);
  });

  it("pide respuestas directas y breves sin cierres genéricos", () => {
    const prompt = systemPrompt("2026-12-28");
    expect(prompt).toMatch(/primera frase responde exactamente lo que se preguntó/);
    expect(prompt).toMatch(/Sé breve por defecto/);
    expect(prompt).toMatch(/sin cierres genéricos|ni cierres genéricos/);
    expect(prompt).toMatch(/usa \[n\]/);
    expect(prompt).not.toMatch(/Cierra recordando/);
    expect(prompt).not.toMatch(/encabezados breves/);
  });

  it("omite módulos ocultos por feature flag", () => {
    const context = alexiaPlatformContext("2026-01-01");
    expect(context).not.toContain("/due-diligence");
    expect(context).not.toContain("/playbook");
    expect(context).not.toContain("/horas");
  });
});

describe("extracto de errores", () => {
  it("resume el JSON del proveedor y oculta llaves", () => {
    expect(errorExcerpt(JSON.stringify({ error: { message: "Incorrect API key provided: sk-abc123456789" } }))).toBe(
      "Incorrect API key provided: sk-***",
    );
    expect(errorExcerpt("x".repeat(500)).length).toBeLessThanOrEqual(201);
    expect(redactSecrets("Bearer abc.def-ghi")).toBe("Bearer ***");
  });
});
