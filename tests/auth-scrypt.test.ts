import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import { authenticate } from "../src/lib/auth/login";
import { DEMO_PASSWORD, resetMemoryStore } from "../src/lib/db/memory";

describe("autenticación con scrypt", () => {
  it("hashea y verifica una contraseña con crypto.scryptSync", () => {
    const stored = hashPassword("LexiaDemo2026!");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(stored.includes("bcrypt")).toBe(false);
    expect(verifyPassword("LexiaDemo2026!", stored)).toBe(true);
    expect(verifyPassword("otra-clave", stored)).toBe(false);
  });

  it("autentica al socio de demostración en el fallback sin base de datos", async () => {
    resetMemoryStore();
    const user = await authenticate("elena.vargas@estudio.pe", DEMO_PASSWORD);
    expect(user?.role).toBe("socio");
    expect(user?.name).toBe("Elena Vargas");
    const rejected = await authenticate("elena.vargas@estudio.pe", "clave-incorrecta");
    expect(rejected).toBeNull();
  });
});
