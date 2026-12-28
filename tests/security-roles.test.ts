import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { POST as runAgentRoute } from "../src/app/api/agents/[id]/run/route";
import { POST as decideRoute } from "../src/app/api/agents/proposals/[id]/decide/route";
import { POST as changePasswordRoute } from "../src/app/api/auth/change-password/route";
import { POST as loginRoute } from "../src/app/api/auth/login/route";
import { POST as logoutRoute } from "../src/app/api/auth/logout/route";
import { GET as meRoute } from "../src/app/api/auth/me/route";
import { POST as registerRoute } from "../src/app/api/auth/register/route";
import { POST as dailyRoundRoute } from "../src/app/api/agents/daily-round/route";
import { POST as reviewRoute } from "../src/app/api/review/route";
import { runAgent } from "../src/lib/agents/engine";
import { loginLimiter, LOGIN_MAX_ATTEMPTS } from "../src/lib/auth/rate-limit";
import { readSessionFromToken } from "../src/lib/auth/server";
import { SESSION_COOKIE } from "../src/lib/auth/session";
import { DEMO_FIRM_ID, DEMO_PASSWORD, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { safeEqual } from "../src/lib/http";
import { DEV_AUTH_SECRET } from "../src/lib/runtime";
import { jsonRequest, loginAs, routeCtx } from "./helpers/http";

const clock = { today: "2026-12-27" };

beforeEach(() => {
  resetMemoryStore();
  jar.clear();
  loginLimiter.clear();
});

describe("roles validados en el servidor", () => {
  it("el practicante recibe 403 en run, decide y review", async () => {
    const run = await runAgent(DEMO_FIRM_ID, "agt-plazos", { triggerType: "manual", clock });
    if (run.skipped) throw new Error("el agente debía correr");
    const proposalId = run.proposals[0].id;

    await loginAs(jar, "usr-lucia");
    const runResponse = await runAgentRoute(jsonRequest("/api/agents/agt-plazos/run", "POST"), routeCtx({ id: "agt-plazos" }));
    expect(runResponse.status).toBe(403);
    const decide = await decideRoute(
      jsonRequest(`/api/agents/proposals/${proposalId}/decide`, "POST", { decision: "approve" }),
      routeCtx({ id: proposalId }),
    );
    expect(decide.status).toBe(403);
    const review = await reviewRoute(jsonRequest("/api/review", "POST", { text: "Contrato de prueba" }));
    expect(review.status).toBe(403);
    expect((await review.json()).error).toMatch(/Revisor/);
    // La propuesta sigue pendiente.
    expect((await memoryStore.getAgentProposal(DEMO_FIRM_ID, proposalId))?.status).toBe("pending");
  });

  it("el abogado sí puede ejecutar agentes y decidir", async () => {
    const run = await runAgent(DEMO_FIRM_ID, "agt-plazos", { triggerType: "manual", clock });
    if (run.skipped) throw new Error("el agente debía correr");
    await loginAs(jar, "usr-mateo");
    const decide = await decideRoute(
      jsonRequest(`/api/agents/proposals/${run.proposals[0].id}/decide`, "POST", { decision: "reject" }),
      routeCtx({ id: run.proposals[0].id }),
    );
    expect(decide.status).toBe(200);
    expect((await decide.json()).proposal.status).toBe("rejected");
  });

  it("CRON_SECRET se compara en tiempo constante y un secreto incorrecto no basta", async () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    vi.stubEnv("CRON_SECRET", "secreto-del-cron-1234567890");
    try {
      const wrong = await dailyRoundRoute(jsonRequest("/api/agents/daily-round", "POST", undefined, { "x-cron-secret": "otro" }));
      expect(wrong.status).toBe(401);
      const right = await dailyRoundRoute(
        jsonRequest("/api/agents/daily-round", "POST", undefined, { "x-cron-secret": "secreto-del-cron-1234567890" }),
      );
      expect(right.status).toBe(200);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("registro de usuarios", () => {
  const newUser = { email: "nuevo@estudio.pe", password: "ClaveNueva2026!", name: "Usuario Nuevo" };

  it("rechaza el registro anónimo (incluso con la base vacía)", async () => {
    const response = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, role: "admin" }));
    expect(response.status).toBe(401);
    expect(await memoryStore.findUserByEmail(newUser.email)).toBeNull();
  });

  it("un socio no puede crear un admin (ni otros usuarios)", async () => {
    await loginAs(jar, "usr-elena");
    const asAdmin = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, role: "admin" }));
    expect(asAdmin.status).toBe(403);
    const asLawyer = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, role: "abogado" }));
    expect(asLawyer.status).toBe(403);
    expect(await memoryStore.findUserByEmail(newUser.email)).toBeNull();
  });

  it("un admin crea usuarios en su propio estudio y valida rol y contraseña", async () => {
    await memoryStore.createUser({
      id: "usr-admin-demo",
      firmId: DEMO_FIRM_ID,
      email: "admin@estudio.pe",
      name: "Admin",
      role: "admin",
      passwordHash: "x",
    });
    await loginAs(jar, "usr-admin-demo");
    const badRole = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, role: "dios" }));
    expect(badRole.status).toBe(400);
    const shortPassword = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, password: "corta" }));
    expect(shortPassword.status).toBe(400);
    const ok = await registerRoute(jsonRequest("/api/auth/register", "POST", { ...newUser, role: "admin", firmId: "firm-otro" }));
    expect(ok.status).toBe(201);
    const created = await memoryStore.findUserByEmail(newUser.email);
    expect(created?.role).toBe("admin");
    expect(created?.firmId).toBe(DEMO_FIRM_ID);
  });
});

describe("C3 · sesiones", () => {
  it("rechaza un token firmado con el secreto por defecto que no está en el almacén", async () => {
    const payload = Buffer.from(
      JSON.stringify({ id: "usr-x", email: "x@x.pe", role: "admin", firm: "x", exp: Date.now() + 1e9 }),
    ).toString("base64url");
    const signature = createHmac("sha256", DEV_AUTH_SECRET).update(payload).digest("base64url");
    const forged = `${"a".repeat(64)}.${payload}.${signature}`;
    expect(await readSessionFromToken(forged)).toBeNull();
    jar.set(SESSION_COOKIE, forged);
    expect((await meRoute()).status).toBe(401);
  });

  it("el rol y el estudio salen del registro almacenado y el logout invalida la sesión", async () => {
    const token = await loginAs(jar, "usr-mateo");
    const session = await readSessionFromToken(token);
    expect(session?.role).toBe("abogado");
    expect(session?.firmId).toBe(DEMO_FIRM_ID);
    await logoutRoute(jsonRequest("/api/auth/logout", "POST", {}));
    expect(await readSessionFromToken(token)).toBeNull();
  });
});

describe("login: límite de intentos", () => {
  it(`responde 429 en español después de ${LOGIN_MAX_ATTEMPTS} intentos fallidos`, async () => {
    const attempt = () =>
      loginRoute(
        jsonRequest("/api/auth/login", "POST", { email: "elena.vargas@estudio.pe", password: "incorrecta" }, {
          "x-forwarded-for": "10.0.0.1",
        }),
      );
    for (let index = 0; index < LOGIN_MAX_ATTEMPTS; index += 1) {
      expect((await attempt()).status).toBe(401);
    }
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toMatch(/Demasiados intentos/);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    // Otra IP no queda bloqueada.
    const otherIp = await loginRoute(
      jsonRequest("/api/auth/login", "POST", { email: "elena.vargas@estudio.pe", password: DEMO_PASSWORD }, {
        "x-forwarded-for": "10.0.0.2",
      }),
    );
    expect(otherIp.status).toBe(200);
    // Cada intento ejecuta scrypt (también para usuarios inexistentes, contra ataques de timing): es lento a propósito.
  }, 30_000);
});

describe("cambio de contraseña", () => {
  it("verifica la actual, valida la nueva y actualiza el hash", async () => {
    await loginAs(jar, "usr-mateo");
    const wrong = await changePasswordRoute(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: "mala", newPassword: "NuevaClave2027!" }),
    );
    expect(wrong.status).toBe(400);
    const short = await changePasswordRoute(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: DEMO_PASSWORD, newPassword: "corta" }),
    );
    expect(short.status).toBe(400);
    const ok = await changePasswordRoute(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: DEMO_PASSWORD, newPassword: "NuevaClave2027!" }),
    );
    expect(ok.status).toBe(200);

    jar.clear();
    const oldLogin = await loginRoute(
      jsonRequest("/api/auth/login", "POST", { email: "mateo.rios@estudio.pe", password: DEMO_PASSWORD }),
    );
    expect(oldLogin.status).toBe(401);
    const newLogin = await loginRoute(
      jsonRequest("/api/auth/login", "POST", { email: "mateo.rios@estudio.pe", password: "NuevaClave2027!" }),
    );
    expect(newLogin.status).toBe(200);
  });

  it("exige sesión", async () => {
    const response = await changePasswordRoute(
      jsonRequest("/api/auth/change-password", "POST", { currentPassword: "a", newPassword: "b" }),
    );
    expect(response.status).toBe(401);
  });
});
