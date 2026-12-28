import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest, loginAs, logoutJar, routeCtx, seedSecondFirm } from "./helpers/http";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
  headers: async () => new Headers(),
}));

vi.setConfig({ testTimeout: 30_000 });

import { POST as postDecideProposal } from "../src/app/api/agents/proposals/[id]/decide/route";
import { GET as getProposals } from "../src/app/api/agents/proposals/route";
import { GET as getCase, PATCH as patchCase } from "../src/app/api/cases/[id]/route";
import { POST as postCase } from "../src/app/api/cases/route";
import { GET as getChats, POST as postChat } from "../src/app/api/chat/route";
import { POST as postClient } from "../src/app/api/clients/route";
import { DELETE as deleteDeadline, PATCH as patchDeadline } from "../src/app/api/deadlines/[id]/route";
import { GET as getDeadlines, POST as postDeadline } from "../src/app/api/deadlines/route";
import { POST as postExportDocx } from "../src/app/api/export-docx/route";
import { POST as postExtensionToken } from "../src/app/api/extension/tokens/route";
import { GET as getJurisprudence } from "../src/app/api/jurisprudence/route";
import { PATCH as patchUser } from "../src/app/api/users/[id]/route";
import { GET as getUsers } from "../src/app/api/users/route";
import { canSeeProposal } from "../src/lib/agents/access";
import type { AgentProposalRecord } from "../src/lib/agents/types";
import { requireApiAuth } from "../src/lib/auth/api";
import { authenticate } from "../src/lib/auth/login";
import { hashPassword, hashPasswordAsync, MAX_PASSWORD_LENGTH, verifyPasswordAsync } from "../src/lib/auth/password";
import { clientIp, RateLimiter } from "../src/lib/auth/rate-limit";
import { changePassword, toPublicSession } from "../src/lib/auth/server";
import { SESSION_COOKIE } from "../src/lib/auth/session";
import { businessDaysBetween, extractDates } from "../src/lib/dates";
import { DEMO_FIRM_ID, DEMO_PASSWORD, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { jsonToDocx } from "../src/lib/docx/export";
import { sonnetModel } from "../src/lib/llm/anthropic";
import { verifyCitations } from "../src/lib/llm/remote";
import { generateIcsCalendar } from "../src/lib/modules/agenda";
import { reviewContract } from "../src/lib/review/engine";
import { proxy } from "../src/proxy";

const ADMIN_ID = "usr-admin-demo";
const ADMIN_HASH = hashPassword("AdminSeguro2026!");

beforeEach(async () => {
  resetMemoryStore();
  jar.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await seedSecondFirm();
  await memoryStore.createUser({
    id: ADMIN_ID,
    firmId: DEMO_FIRM_ID,
    email: "admin@vargas.pe",
    name: "Admin Demo",
    role: "admin",
    passwordHash: ADMIN_HASH,
  });
  await loginAs(jar, ADMIN_ID);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function bearerRequest(token: string) {
  return new Request("http://localhost/api/chat", { headers: { authorization: `Bearer ${token}` } });
}

describe("Fase 1 · auth, rate-limit, scrypt, CSRF y tokens", () => {
  it("prioriza X-Real-IP y toma el último hop de X-Forwarded-For (anti-spoofing)", () => {
    const spoofed = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "1.2.3.4, 198.51.100.77" },
    });
    expect(clientIp(spoofed)).toBe("198.51.100.77");
    const withRealIp = new Request("http://localhost/api/auth/login", {
      headers: { "x-real-ip": "203.0.113.10", "x-forwarded-for": "1.2.3.4, 198.51.100.77" },
    });
    expect(clientIp(withRealIp)).toBe("203.0.113.10");
  });

  it("acota los buckets del RateLimiter sin perder el control del límite", () => {
    const limiter = new RateLimiter(1, 60_000, 5);
    for (let index = 0; index < 50; index += 1) {
      expect(limiter.hit(`ip-${index}`).allowed).toBe(true);
    }
    expect((limiter as unknown as { buckets: Map<string, unknown> }).buckets.size).toBeLessThanOrEqual(5);
    expect(limiter.hit("ip-49").allowed).toBe(false);
  });

  it("rechaza contraseñas más largas que MAX_PASSWORD_LENGTH y verifica en modo async", async () => {
    const huge = "A".repeat(MAX_PASSWORD_LENGTH + 1);
    expect(() => hashPassword(huge)).toThrow();
    await expect(hashPasswordAsync(huge)).rejects.toThrow();
    const hashed = await hashPasswordAsync("ClaveValida2026!");
    expect(await verifyPasswordAsync("ClaveValida2026!", hashed)).toBe(true);
    expect(await verifyPasswordAsync(huge, hashed)).toBe(false);
  });

  it("no autentica usuarios inexistentes ni desactivados", async () => {
    expect(await authenticate("nadie@estudio.pe", DEMO_PASSWORD)).toBeNull();
    expect(await authenticate("mateo.rios@estudio.pe", DEMO_PASSWORD)).not.toBeNull();
    await memoryStore.updateUser(DEMO_FIRM_ID, "usr-mateo", { active: false });
    expect(await authenticate("mateo.rios@estudio.pe", DEMO_PASSWORD)).toBeNull();
  });

  it("bloquea mutaciones cross-origin (CSRF) y cuerpos no JSON", async () => {
    const crossOrigin = await postCase(
      jsonRequest("/api/cases", "POST", { title: "Intento CSRF" }, { origin: "https://otro.inoo.pe" }),
    );
    expect(crossOrigin.status).toBe(403);
    const sameSite = await postCase(
      jsonRequest("/api/cases", "POST", { title: "Subdominio" }, { "sec-fetch-site": "same-site" }),
    );
    expect(sameSite.status).toBe(403);
    const sameOrigin = await postCase(
      jsonRequest("/api/cases", "POST", { title: "Legítimo" }, { origin: "http://localhost" }),
    );
    expect(sameOrigin.status).toBe(201);
    const formPost = await postCase(
      new Request("http://localhost/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "title=x",
      }),
    );
    expect(formPost.status).toBe(400);
  });

  it("emite tokens de extensión con vencimiento y los revoca al cambiar la contraseña", async () => {
    await loginAs(jar, "usr-mateo");
    const created = await postExtensionToken(jsonRequest("/api/extension/tokens", "POST", { label: "Laptop" }));
    expect(created.status).toBe(201);
    const body = (await created.json()) as { token: string; record: { expiresAt: string } };
    const days = (new Date(body.record.expiresAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(89);
    expect(days).toBeLessThanOrEqual(90);

    expect((await requireApiAuth(bearerRequest(body.token))).session?.id).toBe("usr-mateo");

    const user = await memoryStore.findUserById("usr-mateo");
    const result = await changePassword({
      session: toPublicSession(user!),
      currentPassword: DEMO_PASSWORD,
      newPassword: "NuevaClaveSegura2026!",
    });
    expect(result.status).toBe(200);
    expect((await requireApiAuth(bearerRequest(body.token))).error?.status).toBe(401);
  });
});

describe("Fase 2 · administración de usuarios y CRUD completo", () => {
  it("restringe /api/users a admin, evita el auto-bloqueo y revoca accesos al desactivar", async () => {
    await loginAs(jar, "usr-elena");
    expect((await getUsers()).status).toBe(403);

    await loginAs(jar, ADMIN_ID);
    const list = (await (await getUsers()).json()) as { users: Array<{ id: string }> };
    expect(list.users.map((u) => u.id)).toEqual(expect.arrayContaining([ADMIN_ID, "usr-mateo"]));
    expect(list.users.some((u) => u.id.startsWith("usr-otro"))).toBe(false);

    const selfOff = await patchUser(jsonRequest(`/api/users/${ADMIN_ID}`, "PATCH", { active: false }), routeCtx({ id: ADMIN_ID }));
    expect(selfOff.status).toBe(400);
    const selfDemote = await patchUser(jsonRequest(`/api/users/${ADMIN_ID}`, "PATCH", { role: "abogado" }), routeCtx({ id: ADMIN_ID }));
    expect(selfDemote.status).toBe(400);
    const otherFirm = await patchUser(
      jsonRequest("/api/users/usr-otro-socio", "PATCH", { active: false }),
      routeCtx({ id: "usr-otro-socio" }),
    );
    expect(otherFirm.status).toBe(404);

    // Mateo tiene una sesión web abierta: al desactivarlo deja de ser válida.
    const mateoJar = new Map<string, string>();
    const mateoToken = await loginAs(mateoJar, "usr-mateo");
    const off = await patchUser(
      jsonRequest("/api/users/usr-mateo", "PATCH", { active: false, role: "practicante" }),
      routeCtx({ id: "usr-mateo" }),
    );
    expect(off.status).toBe(200);
    expect(((await off.json()) as { user: { active: boolean; role: string } }).user).toMatchObject({
      active: false,
      role: "practicante",
    });
    jar.set(SESSION_COOKIE, mateoToken);
    expect((await getDeadlines(new Request("http://localhost/api/deadlines"))).status).toBe(401);
  });

  it("expone PATCH y DELETE en /api/deadlines/[id] aislado por estudio", async () => {
    await loginAs(jar, "usr-elena");
    const created = await postDeadline(
      jsonRequest("/api/deadlines", "POST", { caseId: "mat-0142", title: "Subsanar", dueDate: "2027-02-10" }),
    );
    expect(created.status).toBe(201);
    const { deadline } = (await created.json()) as { deadline: { id: string } };

    const patched = await patchDeadline(
      jsonRequest(`/api/deadlines/${deadline.id}`, "PATCH", { done: true, dueDate: "2027-02-12" }),
      routeCtx({ id: deadline.id }),
    );
    expect(patched.status).toBe(200);
    expect(((await patched.json()) as { deadline: { done: boolean; dueDate: string } }).deadline).toMatchObject({
      done: true,
      dueDate: "2027-02-12",
    });
    const badDate = await patchDeadline(
      jsonRequest(`/api/deadlines/${deadline.id}`, "PATCH", { dueDate: "viernes" }),
      routeCtx({ id: deadline.id }),
    );
    expect(badDate.status).toBe(400);

    await loginAs(jar, "usr-otro-socio");
    const foreign = await deleteDeadline(jsonRequest(`/api/deadlines/${deadline.id}`, "DELETE"), routeCtx({ id: deadline.id }));
    expect(foreign.status).toBe(404);

    await loginAs(jar, "usr-elena");
    const removed = await deleteDeadline(jsonRequest(`/api/deadlines/${deadline.id}`, "DELETE"), routeCtx({ id: deadline.id }));
    expect(removed.status).toBe(200);
    const after = (await (await getDeadlines(new Request("http://localhost/api/deadlines"))).json()) as {
      deadlines: Array<{ id: string }>;
    };
    expect(after.deadlines.some((d) => d.id === deadline.id)).toBe(false);
  });

  it("GET /api/cases/[id] devuelve notes; clientes validan RUC y correo; jurisprudencia valida year", async () => {
    await loginAs(jar, "usr-elena");
    await patchCase(jsonRequest("/api/cases/mat-0142", "PATCH", { notes: "Apunte reservado" }), routeCtx({ id: "mat-0142" }));
    const detail = await getCase(new Request("http://localhost/api/cases/mat-0142"), routeCtx({ id: "mat-0142" }));
    expect(((await detail.json()) as { case: { notes: string } }).case.notes).toBe("Apunte reservado");

    const badTax = await postClient(jsonRequest("/api/clients", "POST", { name: "Empresa X", kind: "Persona Jurídica", taxId: "12345" }));
    expect(badTax.status).toBe(400);
    const badEmail = await postClient(jsonRequest("/api/clients", "POST", { name: "Empresa X", kind: "Persona Jurídica", email: "no-es-correo" }));
    expect(badEmail.status).toBe(400);

    expect((await getJurisprudence(new Request("http://localhost/api/jurisprudence?year=abc"))).status).toBe(400);
  });
});

describe("Fase 3 · chat multiturno, modelos y privacidad heredada", () => {
  it("envía el historial del hilo al LLM y lo persiste para GET /api/chat", async () => {
    vi.stubEnv("LLM_PROVIDER", "openai");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const sent: Array<Array<{ role: string; content: string }>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: unknown, init?: RequestInit) => {
        sent.push((JSON.parse(String(init?.body ?? "{}")) as { messages: Array<{ role: string; content: string }> }).messages);
        return Response.json({ choices: [{ message: { content: "Respuesta jurídica de prueba." } }] });
      }),
    );
    await loginAs(jar, "usr-mateo");
    const first = await postChat(jsonRequest("/api/chat", "POST", { conversationId: "thr-multi", message: "¿Plazo de prescripción extracontractual?" }));
    expect(first.status).toBe(200);
    const second = await postChat(jsonRequest("/api/chat", "POST", { conversationId: "thr-multi", message: "¿Y cómo se interrumpe?" }));
    expect(second.status).toBe(200);

    expect(sent).toHaveLength(2);
    expect(sent[1].some((m) => m.role === "user" && m.content.includes("prescripción extracontractual"))).toBe(true);
    expect(sent[1].some((m) => m.role === "assistant" && m.content.includes("Respuesta jurídica"))).toBe(true);

    const list = (await (await getChats(new Request("http://localhost/api/chat"))).json()) as {
      conversations: Array<{ id: string; messages: unknown[] }>;
    };
    expect(list.conversations.find((c) => c.id === "thr-multi")?.messages).toHaveLength(4);
  });

  it("verifyCitations no adjunta fuentes si la respuesta no cita ningún [n]", () => {
    const ids = ["cc-art-1985"];
    expect(verifyCitations("Respuesta sin marcadores.", ids)).toEqual([]);
  });

  it("separa el modelo sonnet mediante ANTHROPIC_SONNET_MODEL", () => {
    vi.stubEnv("ANTHROPIC_MODEL", "claude-opus-5-6");
    vi.stubEnv("ANTHROPIC_SONNET_MODEL", "claude-sonnet-x");
    expect(sonnetModel()).toBe("claude-sonnet-x");
    vi.stubEnv("ANTHROPIC_SONNET_MODEL", "");
    expect(sonnetModel()).toBe("claude-opus-5-6");
  });

  it("las propuestas de una reunión solo las ven su creador o admin/socio", async () => {
    const proposal: AgentProposalRecord = {
      id: "prop-reunion-privada",
      firmId: DEMO_FIRM_ID,
      agentId: "agt-plazos",
      runId: null,
      caseId: "mat-0142",
      clientId: null,
      title: "Minuta pendiente: comité de honorarios",
      description: "Reservado",
      actionType: "generate_minutes",
      payload: { meetingId: "mtg-privada", meetingCreatedBy: "usr-elena", body: "Minuta" },
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
    };
    await memoryStore.upsertAgentProposal(proposal);

    expect(canSeeProposal(proposal, null, { id: "usr-mateo", role: "abogado" })).toBe(false);
    expect(canSeeProposal(proposal, null, { id: "usr-elena", role: "abogado" })).toBe(true);
    expect(canSeeProposal({ ...proposal, payload: { meetingId: "mtg-x" } }, null, { id: "usr-mateo", role: "abogado" })).toBe(false);

    await loginAs(jar, "usr-mateo");
    const list = (await (await getProposals(new Request("http://localhost/api/agents/proposals"))).json()) as {
      proposals: Array<{ id: string }>;
    };
    expect(list.proposals.some((p) => p.id === proposal.id)).toBe(false);
    const decide = await postDecideProposal(
      jsonRequest(`/api/agents/proposals/${proposal.id}/decide`, "POST", { decision: "reject" }),
      routeCtx({ id: proposal.id }),
    );
    expect(decide.status).toBe(404);

    await loginAs(jar, "usr-elena");
    const own = (await (await getProposals(new Request("http://localhost/api/agents/proposals"))).json()) as {
      proposals: Array<{ id: string }>;
    };
    expect(own.proposals.some((p) => p.id === proposal.id)).toBe(true);
  });
});

describe("Fase 4 · proxy, revisor, fechas, ICS y DOCX", () => {
  it("proxy: URL malformada en /blog no lanza URIError y rutas privadas sin cookie redirigen a /login", () => {
    expect(() => proxy(new NextRequest("http://localhost/blog/%E0%A4"))).not.toThrow();
    const unauth = proxy(new NextRequest("http://localhost/casos"));
    expect(unauth.status).toBe(307);
    expect(unauth.headers.get("location")).toContain("/login");
    const authed = proxy(new NextRequest("http://localhost/casos", { headers: { cookie: `${SESSION_COOKIE}=tok` } }));
    expect(authed.status).not.toBe(307);
  });

  it("revisor: reconoce cláusulas undécima en adelante sin remisiones rotas falsas", () => {
    const clauses = [
      "PRIMERA", "SEGUNDA", "TERCERA", "CUARTA", "QUINTA", "SEXTA", "SÉPTIMA", "OCTAVA", "NOVENA", "DÉCIMA",
      "UNDÉCIMA", "DUODÉCIMA",
    ];
    const text = clauses
      .map((name, index) => `${name}.- Contenido de la cláusula ${index + 1}.${index === 0 ? " Conforme a la cláusula duodécima." : ""}`)
      .join("\n\n");
    const findings = reviewContract(text);
    expect(findings.filter((f) => f.id.startsWith("ref-inexistente"))).toHaveLength(0);
  });

  it("fechas: descarta 31/02/2027 y excluye feriados peruanos del cómputo hábil", () => {
    expect(extractDates("Firmado el 31/02/2027 y vence el 15/03/2027.").map((d) => d.iso)).toEqual(["2027-03-15"]);
    // 28 y 29 de julio de 2026 (martes y miércoles) son Fiestas Patrias.
    expect(businessDaysBetween("2026-07-27", "2026-07-30")).toBe(1);
    // 25 de diciembre de 2026 (viernes) es feriado.
    expect(businessDaysBetween("2026-12-24", "2026-12-28")).toBe(1);
  });

  it("ICS: incluye DTSTAMP, DTSTART con zona horaria y escapa saltos de línea", () => {
    const ics = generateIcsCalendar(
      [{ id: "ev-1", kind: "audiencia", title: "Audiencia\r\nSala 3", date: "2027-03-10", time: "09:30", matterId: "mat-0142", detail: "Llevar poderes" }],
      "Agenda",
      new Date("2027-01-01T12:00:00Z"),
    );
    expect(ics).toContain("DTSTAMP:20270101T120000Z");
    expect(ics).toContain("DTSTART;TZID=America/Lima:20270310T093000");
    expect(ics.split("\r\n").every((line) => !line.includes("\r") && !line.includes("\n"))).toBe(true);
  });

  it("DOCX: tolera celdas vacías, listas de 5 niveles y colores no hex", async () => {
    const nest = (level: number): Record<string, unknown> => ({
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: `Nivel ${level}` }] },
            ...(level < 4 ? [nest(level + 1)] : []),
          ],
        },
      ],
    });
    const doc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Color CSS", marks: [{ type: "textStyle", attrs: { color: "rgb(1,2,3)" } }] }] },
        { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [] }, { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Celda" }] }] }] }] },
        nest(0),
      ],
    };
    const buffer = await jsonToDocx("Prueba", doc as never);
    expect(buffer.byteLength).toBeGreaterThan(1000);

    await loginAs(jar, "usr-elena");
    const response = await postExportDocx(jsonRequest("/api/export-docx", "POST", { title: "Prueba", json: doc, text: "Respaldo" }));
    expect(response.status).toBe(200);
  });

  it("sin sesión las mutaciones responden 401", async () => {
    logoutJar(jar);
    expect((await postCase(jsonRequest("/api/cases", "POST", { title: "Sin sesión" }))).status).toBe(401);
  });
});
