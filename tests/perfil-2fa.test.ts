import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
  headers: async () => new Headers(),
}));

import { jsonRequest, loginAs } from "./helpers/http";
import { POST as loginPost } from "../src/app/api/auth/login/route";
import { POST as twoFactorPost } from "../src/app/api/auth/two-factor/route";
import { POST as changePasswordPost } from "../src/app/api/auth/change-password/route";
import { GET as profileGet, PATCH as profilePatch } from "../src/app/api/profile/route";
import { POST as emailPost } from "../src/app/api/profile/email/route";
import { POST as setupPost } from "../src/app/api/profile/two-factor/setup/route";
import { POST as enablePost } from "../src/app/api/profile/two-factor/enable/route";
import { POST as disablePost } from "../src/app/api/profile/two-factor/disable/route";
import { POST as regeneratePost } from "../src/app/api/profile/two-factor/recovery-codes/route";
import { loginEmailLimiter, loginLimiter, passwordChangeLimiter } from "../src/lib/auth/rate-limit";
import { hashToken } from "../src/lib/auth/server";
import { SESSION_COOKIE, canAccess, type RoleId } from "../src/lib/auth/session";
import {
  LOGIN_CHALLENGE_COOKIE,
  MAX_CHALLENGE_ATTEMPTS,
  profileVerifyLimiter,
  twoFactorIpLimiter,
  twoFactorLoginLimiter,
} from "../src/lib/auth/two-factor";
import {
  RECOVERY_CODE_COUNT,
  TOTP_PERIOD,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  hashRecoveryCode,
  looksLikeRecoveryCode,
  totpQrDataUrl,
  totpStep,
  totpUri,
  verifyTotpCode,
} from "../src/lib/auth/totp";
import { DEMO_PASSWORD, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { PRIVATE_ROUTES, isPrivatePath } from "../src/lib/seo/http-rules";
import { config as proxyConfig } from "../src/proxy";

const ELENA = { id: "usr-elena", email: "elena.vargas@estudio.pe" };

function resetLimiters() {
  for (const limiter of [
    loginLimiter,
    loginEmailLimiter,
    passwordChangeLimiter,
    profileVerifyLimiter,
    twoFactorIpLimiter,
    twoFactorLoginLimiter,
  ]) {
    limiter.clear();
  }
}

/** Activa el 2FA de Elena por las rutas reales y devuelve el secreto y los códigos. */
async function enableTwoFactor() {
  const setup = await setupPost(jsonRequest("/api/profile/two-factor/setup", "POST", { currentPassword: DEMO_PASSWORD }));
  expect(setup.status).toBe(200);
  const setupData = (await setup.json()) as { qrDataUrl: string; manualKey: string };
  expect(setupData.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  const secret = setupData.manualKey.replace(/\s/g, "");
  const enable = await enablePost(
    jsonRequest("/api/profile/two-factor/enable", "POST", { code: generateTotpCode(secret) }),
  );
  expect(enable.status).toBe(200);
  const { recoveryCodes } = (await enable.json()) as { recoveryCodes: string[] };
  return { secret, recoveryCodes };
}

async function passwordLogin(email = ELENA.email, password = DEMO_PASSWORD) {
  jar.delete(SESSION_COOKIE);
  return loginPost(jsonRequest("/api/auth/login", "POST", { email, password }));
}

beforeEach(() => {
  resetMemoryStore();
  resetLimiters();
  jar.clear();
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.TOTP_ENCRYPTION_KEY;
});

describe("TOTP", () => {
  it("genera secretos base32 de 160 bits y una URI otpauth compatible", async () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateTotpSecret()).not.toBe(secret);
    const uri = totpUri(secret, ELENA.email);
    expect(uri.startsWith("otpauth://totp/LexIA:")).toBe(true);
    expect(uri).toContain("issuer=LexIA");
    expect(uri).toContain("digits=6");
    expect(uri).toContain("period=30");
    expect((await totpQrDataUrl(secret, ELENA.email)).startsWith("data:image/png;base64,")).toBe(true);
  });

  it("verifica el código vigente y tolera ±1 paso, pero no más", () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, { timestamp: now })).toBe(totpStep(now));
    expect(verifyTotpCode(secret, code, { timestamp: now + TOTP_PERIOD * 1000 })).toBe(totpStep(now));
    expect(verifyTotpCode(secret, code, { timestamp: now - TOTP_PERIOD * 1000 })).toBe(totpStep(now));
    expect(verifyTotpCode(secret, code, { timestamp: now + 3 * TOTP_PERIOD * 1000 })).toBeNull();
    expect(verifyTotpCode(secret, "000000x", { timestamp: now })).toBeNull();
    expect(verifyTotpCode(generateTotpSecret(), code, { timestamp: now })).toBeNull();
  });

  it("rechaza un paso ya usado (anti-replay)", () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const code = generateTotpCode(secret, now);
    expect(verifyTotpCode(secret, code, { timestamp: now, afterStep: totpStep(now) })).toBeNull();
    expect(verifyTotpCode(secret, code, { timestamp: now, afterStep: totpStep(now) - 1 })).toBe(totpStep(now));
  });
});

describe("cifrado del secreto TOTP", () => {
  it("cifra con AES-256-GCM y descifra con la misma clave", () => {
    const secret = generateTotpSecret();
    const a = encryptTotpSecret(secret);
    const b = encryptTotpSecret(secret);
    expect(a.startsWith("v1:")).toBe(true);
    expect(a).not.toBe(b);
    expect(a).not.toContain(secret);
    expect(decryptTotpSecret(a)).toBe(secret);
  });

  it("detecta alteraciones y claves distintas", () => {
    const secret = generateTotpSecret();
    const payload = encryptTotpSecret(secret);
    const parts = payload.split(":");
    const tampered = [...parts.slice(0, 3), Buffer.from("otro-contenido").toString("base64url")].join(":");
    expect(decryptTotpSecret(tampered)).toBeNull();
    expect(decryptTotpSecret("basura")).toBeNull();
    process.env.TOTP_ENCRYPTION_KEY = "clave-distinta-para-el-2fa-0123456789";
    expect(decryptTotpSecret(payload)).toBeNull();
    const withKey = encryptTotpSecret(secret);
    expect(decryptTotpSecret(withKey)).toBe(secret);
  });
});

describe("códigos de recuperación", () => {
  it("genera 10 códigos únicos legibles y solo guarda su hash", async () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(RECOVERY_CODE_COUNT);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
      expect(looksLikeRecoveryCode(code.toLowerCase().replace("-", " "))).toBe(true);
    }
    expect(hashRecoveryCode(codes[0])).toBe(hashRecoveryCode(codes[0].toLowerCase()));
    expect(hashRecoveryCode(codes[0])).not.toContain(codes[0]);
  });

  it("un código usado queda invalidado y regenerar invalida los anteriores", async () => {
    await loginAs(jar, ELENA.id);
    const { recoveryCodes } = await enableTwoFactor();
    expect(recoveryCodes).toHaveLength(RECOVERY_CODE_COUNT);
    expect(await memoryStore.countRecoveryCodes(ELENA.id)).toBe(RECOVERY_CODE_COUNT);

    expect(await memoryStore.consumeRecoveryCode(ELENA.id, hashRecoveryCode(recoveryCodes[0]))).toBe(true);
    expect(await memoryStore.consumeRecoveryCode(ELENA.id, hashRecoveryCode(recoveryCodes[0]))).toBe(false);
    expect(await memoryStore.countRecoveryCodes(ELENA.id)).toBe(RECOVERY_CODE_COUNT - 1);

    const wrong = await regeneratePost(
      jsonRequest("/api/profile/two-factor/recovery-codes", "POST", { currentPassword: "incorrecta-123" }),
    );
    expect(wrong.status).toBe(400);
    const ok = await regeneratePost(
      jsonRequest("/api/profile/two-factor/recovery-codes", "POST", { currentPassword: DEMO_PASSWORD }),
    );
    expect(ok.status).toBe(200);
    const fresh = ((await ok.json()) as { recoveryCodes: string[] }).recoveryCodes;
    expect(fresh).toHaveLength(RECOVERY_CODE_COUNT);
    expect(await memoryStore.consumeRecoveryCode(ELENA.id, hashRecoveryCode(recoveryCodes[1]))).toBe(false);
    expect(await memoryStore.consumeRecoveryCode(ELENA.id, hashRecoveryCode(fresh[0]))).toBe(true);
  });
});

describe("activación y desactivación del 2FA", () => {
  it("exige contraseña para empezar, guarda el secreto cifrado y cierra las demás sesiones", async () => {
    const other = await loginAs(jar, ELENA.id);
    const current = await loginAs(jar, ELENA.id);
    const denied = await setupPost(jsonRequest("/api/profile/two-factor/setup", "POST", { currentPassword: "mala-clave-99" }));
    expect(denied.status).toBe(400);

    const { secret } = await enableTwoFactor();
    const stored = await memoryStore.getUserTotp(ELENA.id);
    expect(stored?.enabledAt).toBeTruthy();
    expect(stored?.secretEnc).not.toContain(secret);
    expect(decryptTotpSecret(stored?.secretEnc)).toBe(secret);
    expect(stored?.pendingSecretEnc).toBeNull();

    expect(await memoryStore.findSessionByTokenHash(hashToken(other))).toBeNull();
    expect(await memoryStore.findSessionByTokenHash(hashToken(current))).not.toBeNull();

    const profile = (await (await profileGet()).json()) as { profile: { twoFactor: { enabled: boolean } } };
    expect(profile.profile.twoFactor.enabled).toBe(true);
    expect(JSON.stringify(profile)).not.toContain(secret);
  });

  it("rechaza un código incorrecto al confirmar", async () => {
    await loginAs(jar, ELENA.id);
    await setupPost(jsonRequest("/api/profile/two-factor/setup", "POST", { currentPassword: DEMO_PASSWORD }));
    const bad = await enablePost(jsonRequest("/api/profile/two-factor/enable", "POST", { code: "000000" }));
    expect(bad.status).toBe(400);
    expect((await memoryStore.getUserTotp(ELENA.id))?.enabledAt).toBeNull();
  });

  it("desactivar pide contraseña y un código TOTP o de recuperación", async () => {
    await loginAs(jar, ELENA.id);
    const { recoveryCodes } = await enableTwoFactor();
    const noCode = await disablePost(
      jsonRequest("/api/profile/two-factor/disable", "POST", { currentPassword: DEMO_PASSWORD, code: "" }),
    );
    expect(noCode.status).toBe(400);
    const badPassword = await disablePost(
      jsonRequest("/api/profile/two-factor/disable", "POST", { currentPassword: "mala-clave-99", code: recoveryCodes[0] }),
    );
    expect(badPassword.status).toBe(400);
    const ok = await disablePost(
      jsonRequest("/api/profile/two-factor/disable", "POST", { currentPassword: DEMO_PASSWORD, code: recoveryCodes[0] }),
    );
    expect(ok.status).toBe(200);
    expect((await memoryStore.findUserById(ELENA.id))?.twoFactorEnabled).toBe(false);
    expect(await memoryStore.countRecoveryCodes(ELENA.id)).toBe(0);
    const login = await passwordLogin();
    expect(((await login.json()) as { session?: unknown }).session).toBeTruthy();
  });

  it("limita los intentos de verificación desde /perfil", async () => {
    await loginAs(jar, ELENA.id);
    let last = 0;
    for (let i = 0; i < 9; i += 1) {
      last = (await setupPost(jsonRequest("/api/profile/two-factor/setup", "POST", { currentPassword: "mala-clave-99" })))
        .status;
    }
    expect(last).toBe(429);
  });
});

describe("login con segundo paso", () => {
  it("sin 2FA el login crea la sesión directamente", async () => {
    const response = await passwordLogin();
    expect(response.status).toBe(200);
    expect(jar.get(SESSION_COOKIE)).toBeTruthy();
  });

  it("con 2FA no crea sesión tras la contraseña y la abre solo con un código válido", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-30T15:00:00Z"));
    await loginAs(jar, ELENA.id);
    const { secret } = await enableTwoFactor();

    const first = await passwordLogin();
    expect(first.status).toBe(200);
    const data = (await first.json()) as { twoFactorRequired?: boolean; session?: unknown };
    expect(data.twoFactorRequired).toBe(true);
    expect(data.session).toBeUndefined();
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
    expect(jar.get(LOGIN_CHALLENGE_COOKIE)).toBeTruthy();

    // Sin desafío no hay segundo paso posible.
    const challenge = jar.get(LOGIN_CHALLENGE_COOKIE)!;
    jar.delete(LOGIN_CHALLENGE_COOKIE);
    expect((await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: "123456" }))).status).toBe(401);
    jar.set(LOGIN_CHALLENGE_COOKIE, challenge);

    const wrong = await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: "000000" }));
    expect(wrong.status).toBe(401);
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();

    // El código usado al activar no se acepta de nuevo (anti-replay): hay que esperar al siguiente.
    const replay = await twoFactorPost(
      jsonRequest("/api/auth/two-factor", "POST", { code: generateTotpCode(secret) }),
    );
    expect(replay.status).toBe(401);

    vi.setSystemTime(new Date(Date.now() + TOTP_PERIOD * 1000));
    const code = generateTotpCode(secret);
    const ok = await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code }));
    expect(ok.status).toBe(200);
    const okData = (await ok.json()) as { session?: { id: string }; method?: string };
    expect(okData.session?.id).toBe(ELENA.id);
    expect(okData.method).toBe("totp");
    expect(jar.get(SESSION_COOKIE)).toBeTruthy();
    expect(jar.get(LOGIN_CHALLENGE_COOKIE)).toBe("");

    // El desafío es de un solo uso y el mismo código tampoco sirve otra vez.
    const again = await passwordLogin();
    expect(((await again.json()) as { twoFactorRequired?: boolean }).twoFactorRequired).toBe(true);
    expect((await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code }))).status).toBe(401);
  });

  it("acepta un código de recuperación una sola vez", async () => {
    await loginAs(jar, ELENA.id);
    const { recoveryCodes } = await enableTwoFactor();

    await passwordLogin();
    const ok = await twoFactorPost(
      jsonRequest("/api/auth/two-factor", "POST", { code: recoveryCodes[3].toLowerCase() }),
    );
    expect(ok.status).toBe(200);
    const data = (await ok.json()) as { method?: string; recoveryCodesRemaining?: number };
    expect(data.method).toBe("recovery");
    expect(data.recoveryCodesRemaining).toBe(RECOVERY_CODE_COUNT - 1);

    await passwordLogin();
    const reused = await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: recoveryCodes[3] }));
    expect(reused.status).toBe(401);
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
  });

  it("invalida el desafío tras demasiados códigos incorrectos", async () => {
    await loginAs(jar, ELENA.id);
    const { recoveryCodes } = await enableTwoFactor();
    await passwordLogin();
    for (let i = 0; i < MAX_CHALLENGE_ATTEMPTS; i += 1) {
      expect((await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: "111111" }))).status).toBe(401);
    }
    const blocked = await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: recoveryCodes[0] }));
    expect(blocked.status).toBe(401);
    expect(((await blocked.json()) as { error: string }).error).toMatch(/vuelve a ingresar/i);
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
    // El código de recuperación no se gastó.
    expect(await memoryStore.countRecoveryCodes(ELENA.id)).toBe(RECOVERY_CODE_COUNT);
  });

  it("rechaza desafíos caducados", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    await loginAs(jar, ELENA.id);
    const { recoveryCodes } = await enableTwoFactor();
    await passwordLogin();
    vi.setSystemTime(new Date(Date.now() + 6 * 60 * 1000));
    const expired = await twoFactorPost(jsonRequest("/api/auth/two-factor", "POST", { code: recoveryCodes[0] }));
    expect(expired.status).toBe(401);
  });
});

describe("cambio de contraseña desde el perfil", () => {
  it("valida la actual y la nueva, y cierra solo las demás sesiones", async () => {
    const other = await loginAs(jar, ELENA.id);
    const current = await loginAs(jar, ELENA.id);
    const wrong = await changePasswordPost(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: "mala-clave-99", newPassword: "NuevaClave2026!" }),
    );
    expect(wrong.status).toBe(400);
    const short = await changePasswordPost(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: DEMO_PASSWORD, newPassword: "corta" }),
    );
    expect(short.status).toBe(400);
    const tooLong = await changePasswordPost(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: DEMO_PASSWORD, newPassword: "x".repeat(300) }),
    );
    expect(tooLong.status).toBe(400);
    const ok = await changePasswordPost(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: DEMO_PASSWORD, newPassword: "NuevaClave2026!" }),
    );
    expect(ok.status).toBe(200);
    expect(await memoryStore.findSessionByTokenHash(hashToken(other))).toBeNull();
    expect(await memoryStore.findSessionByTokenHash(hashToken(current))).not.toBeNull();
    expect((await memoryStore.findUserById(ELENA.id))?.passwordHash.startsWith("scrypt$")).toBe(true);
    expect((await passwordLogin(ELENA.email, "NuevaClave2026!")).status).toBe(200);
  });
});

describe("cambio de correo", () => {
  it("pide la contraseña, valida formato y unicidad sin distinguir mayúsculas", async () => {
    await loginAs(jar, ELENA.id);
    const send = (body: Record<string, unknown>) => emailPost(jsonRequest("/api/profile/email", "POST", body));
    expect((await send({ newEmail: "nuevo@estudio.pe", currentPassword: "mala-clave-99" })).status).toBe(400);
    expect((await send({ newEmail: "no-es-correo", currentPassword: DEMO_PASSWORD })).status).toBe(400);
    expect((await send({ newEmail: "MATEO.RIOS@Estudio.pe", currentPassword: DEMO_PASSWORD })).status).toBe(409);
    expect((await send({ newEmail: ELENA.email.toUpperCase(), currentPassword: DEMO_PASSWORD })).status).toBe(400);
    expect((await memoryStore.findUserById(ELENA.id))?.email).toBe(ELENA.email);
  });

  it("normaliza el correo como el login, conserva la sesión actual y cierra las demás", async () => {
    const other = await loginAs(jar, ELENA.id);
    const current = await loginAs(jar, ELENA.id);
    const response = await emailPost(
      jsonRequest("/api/profile/email", "POST", { newEmail: "  Elena.Nueva@Estudio.PE ", currentPassword: DEMO_PASSWORD }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as { session: { email: string } };
    expect(data.session.email).toBe("elena.nueva@estudio.pe");
    expect(await memoryStore.findSessionByTokenHash(hashToken(other))).toBeNull();
    expect(await memoryStore.findSessionByTokenHash(hashToken(current))).not.toBeNull();
    expect((await passwordLogin("elena.nueva@estudio.pe")).status).toBe(200);
    expect((await passwordLogin(ELENA.email)).status).toBe(401);
  });
});

describe("datos personales", () => {
  it("edita nombre y cargo, pero nunca el rol", async () => {
    await loginAs(jar, "usr-lucia");
    const response = await profilePatch(
      jsonRequest("/api/profile", "PATCH", { name: "  Lucía   Paredes Ruiz ", jobTitle: "Practicante de litigios", role: "admin" }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as { profile: { name: string; jobTitle: string; role: RoleId } };
    expect(data.profile.name).toBe("Lucía Paredes Ruiz");
    expect(data.profile.jobTitle).toBe("Practicante de litigios");
    expect(data.profile.role).toBe("practicante");
    expect((await memoryStore.findUserById("usr-lucia"))?.role).toBe("practicante");
    expect((await profilePatch(jsonRequest("/api/profile", "PATCH", { name: "" }))).status).toBe(400);
    expect((await profilePatch(jsonRequest("/api/profile", "PATCH", { name: "Lucía", jobTitle: "x".repeat(200) }))).status).toBe(400);
  });

  it("exige sesión y rechaza otros orígenes", async () => {
    expect((await profileGet()).status).toBe(401);
    await loginAs(jar, ELENA.id);
    const crossSite = await profilePatch(
      jsonRequest("/api/profile", "PATCH", { name: "Elena" }, { Origin: "https://malicioso.example" }),
    );
    expect(crossSite.status).toBe(403);
    const crossSiteEmail = await emailPost(
      jsonRequest("/api/profile/email", "POST", { newEmail: "x@y.pe", currentPassword: DEMO_PASSWORD }, { "Sec-Fetch-Site": "cross-site" }),
    );
    expect(crossSiteEmail.status).toBe(403);
  });

  it("/perfil es privada y accesible para todos los roles", () => {
    for (const role of ["admin", "socio", "abogado", "practicante"] as RoleId[]) {
      expect(canAccess(role, "/perfil")).toBe(true);
    }
    expect(PRIVATE_ROUTES).toContain("/perfil");
    expect(isPrivatePath("/perfil")).toBe(true);
    expect(proxyConfig.matcher).toContain("/perfil/:path*");
  });
});
