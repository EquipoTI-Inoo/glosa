import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => undefined,
}));

import { GET as demoRoute } from "../src/app/api/auth/demo/route";
import { verifyPassword } from "../src/lib/auth/password";
import { getStore, memoryStore } from "../src/lib/db";
import { ConfigError, DEV_AUTH_SECRET, authSecret, isDemoMode, validateRuntimeConfig } from "../src/lib/runtime";
import { hashPassword as bootstrapHash, readBootstrapConfig } from "../scripts/bootstrap.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("C3 · AUTH_SECRET en producción", () => {
  it("en desarrollo permite el secreto por defecto", () => {
    vi.stubEnv("AUTH_SECRET", "");
    expect(authSecret()).toBe(DEV_AUTH_SECRET);
  });

  it("en producción exige un secreto propio de al menos 32 caracteres", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("AUTH_SECRET", "");
    expect(() => authSecret()).toThrow(ConfigError);
    vi.stubEnv("AUTH_SECRET", DEV_AUTH_SECRET);
    expect(() => authSecret()).toThrow(/AUTH_SECRET/);
    vi.stubEnv("AUTH_SECRET", "corto");
    expect(() => authSecret()).toThrow(/32 caracteres/);
    vi.stubEnv("AUTH_SECRET", "x".repeat(40));
    expect(authSecret()).toBe("x".repeat(40));
  });

  it("durante next build no exige secretos ni base de datos", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("DATABASE_URL", "");
    expect(() => validateRuntimeConfig()).not.toThrow();
    expect(authSecret()).toBe(DEV_AUTH_SECRET);
  });
});

describe("C4 · DATABASE_URL en producción", () => {
  it("no cae en silencio al modo memoria", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("LEXIA_ALLOW_MEMORY_MODE", "");
    expect(() => getStore()).toThrow(/DATABASE_URL/);
  });

  it("permite el modo memoria solo con LEXIA_ALLOW_MEMORY_MODE=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("LEXIA_ALLOW_MEMORY_MODE", "true");
    expect(getStore()).toBe(memoryStore);
  });
});

describe("C1 · credenciales demo", () => {
  it("el endpoint demo no revela nada por defecto ni en producción", async () => {
    vi.stubEnv("LEXIA_DEMO_MODE", "");
    expect(await (await demoRoute()).json()).toEqual({ enabled: false });
    vi.stubEnv("LEXIA_DEMO_MODE", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoMode()).toBe(false);
    expect(await (await demoRoute()).json()).toEqual({ enabled: false });
  });

  it("solo con LEXIA_DEMO_MODE=true fuera de producción ofrece las cuentas", async () => {
    vi.stubEnv("LEXIA_DEMO_MODE", "true");
    vi.stubEnv("NODE_ENV", "development");
    const data = await (await demoRoute()).json();
    expect(data.enabled).toBe(true);
    expect(data.accounts.length).toBe(3);
  });
});

describe("C2 · db:bootstrap", () => {
  const base = {
    DATABASE_URL: "postgres://localhost/lexia",
    ADMIN_EMAIL: "Admin@MiEstudio.pe",
    ADMIN_PASSWORD: "UnaClaveLarga2027",
    FIRM_NAME: "Estudio Pérez & Asociados",
  };

  it("valida variables obligatorias y longitud mínima de la contraseña", () => {
    expect(readBootstrapConfig({}).errors.length).toBeGreaterThanOrEqual(4);
    expect(readBootstrapConfig({ ...base, ADMIN_PASSWORD: "corta" }).errors.join(" ")).toMatch(/10 caracteres/);
    expect(readBootstrapConfig({ ...base, ADMIN_PASSWORD: "LexiaDemo2026!" }).errors.join(" ")).toMatch(/demostración/);
    expect(readBootstrapConfig({ ...base, ADMIN_EMAIL: "no-es-correo" }).errors.join(" ")).toMatch(/correo/);
  });

  it("normaliza el correo, deriva el id del estudio y hashea con el mismo scrypt de la app", () => {
    const { errors, config } = readBootstrapConfig(base);
    expect(errors).toEqual([]);
    expect(config.email).toBe("admin@miestudio.pe");
    expect(config.firmId).toBe("firm-estudio-perez-asociados");
    const hash = bootstrapHash(base.ADMIN_PASSWORD);
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(verifyPassword(base.ADMIN_PASSWORD, hash)).toBe(true);
    expect(verifyPassword("otra", hash)).toBe(false);
  });
});
