import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { PATCH as patchAgent } from "../src/app/api/agents/[id]/route";
import { POST as postAgent } from "../src/app/api/agents/route";
import { PATCH as patchCase } from "../src/app/api/cases/[id]/route";
import { POST as postCase } from "../src/app/api/cases/route";
import { PATCH as patchClient } from "../src/app/api/clients/[id]/route";
import { POST as postClient } from "../src/app/api/clients/route";
import { POST as postDeadline } from "../src/app/api/deadlines/route";
import { PATCH as patchMeeting } from "../src/app/api/meetings/[id]/route";
import { POST as postMeeting } from "../src/app/api/meetings/route";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { isIsoDate } from "../src/lib/validation";
import { jsonRequest, loginAs, routeCtx, seedSecondFirm } from "./helpers/http";

beforeEach(async () => {
  resetMemoryStore();
  jar.clear();
  await seedSecondFirm();
  await loginAs(jar, "usr-elena");
});

describe("A4 · enums y fechas", () => {
  it("valida fechas ISO reales", () => {
    expect(isIsoDate("2027-01-15")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("viernes")).toBe(false);
    expect(isIsoDate("15/01/2027")).toBe(false);
  });

  it("rechaza con 400 en español una parte representada o estado inválido", async () => {
    const badParty = await postCase(jsonRequest("/api/cases", "POST", { title: "Caso", representedParty: "Villano" }));
    expect(badParty.status).toBe(400);
    expect((await badParty.json()).error).toMatch(/parte representada/i);
    const badStatus = await patchCase(
      jsonRequest("/api/cases/mat-0142", "PATCH", { status: "archivadísimo" }),
      routeCtx({ id: "mat-0142" }),
    );
    expect(badStatus.status).toBe(400);
    const badKind = await postClient(jsonRequest("/api/clients", "POST", { name: "X", kind: "Marciano" }));
    expect(badKind.status).toBe(400);
  });

  it("rechaza dueDate en texto libre", async () => {
    const response = await postDeadline(
      jsonRequest("/api/deadlines", "POST", { caseId: "mat-0142", title: "Presentar escrito", dueDate: "viernes" }),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/AAAA-MM-DD/);
    const ok = await postDeadline(
      jsonRequest("/api/deadlines", "POST", { caseId: "mat-0142", title: "Presentar escrito", dueDate: "2027-01-15" }),
    );
    expect(ok.status).toBe(201);
  });

  it("rechaza source/status de reunión y autonomy/modelTier de agente inválidos", async () => {
    const meeting = await postMeeting(jsonRequest("/api/meetings", "POST", { title: "R", source: "telepatia" }));
    expect(meeting.status).toBe(400);
    const meetingStatus = await postMeeting(jsonRequest("/api/meetings", "POST", { title: "R", status: "cerrada" }));
    expect(meetingStatus.status).toBe(400);
    const agreements = await postMeeting(
      jsonRequest("/api/meetings", "POST", { title: "R", agreements: [{ text: "x", dueDate: "mañana" }] }),
    );
    expect(agreements.status).toBe(400);
    const autonomy = await patchAgent(
      jsonRequest("/api/agents/agt-plazos", "PATCH", { autonomy: "total" }),
      routeCtx({ id: "agt-plazos" }),
    );
    expect(autonomy.status).toBe(400);
    const tier = await postAgent(jsonRequest("/api/agents", "POST", { name: "Nuevo", modelTier: "gpt" }));
    expect(tier.status).toBe(400);
    const json = await postCase(new Request("http://localhost/api/cases", { method: "POST", body: "{no-json" }));
    expect(json.status).toBe(400);
  });
});

describe("A6 · lista blanca: id y firmId del body se ignoran", () => {
  it("POST /api/cases genera su propio id y usa el estudio de la sesión", async () => {
    const response = await postCase(
      jsonRequest("/api/cases", "POST", { id: "mat-otro", firmId: "firm-otro", title: "Intento de pisar" }),
    );
    expect(response.status).toBe(201);
    const created = (await response.json()).case;
    expect(created.id).not.toBe("mat-otro");
    expect(await memoryStore.getCase(DEMO_FIRM_ID, created.id)).toBeTruthy();
    expect((await memoryStore.getCase("firm-otro", "mat-otro"))?.title).toBe("Caso del otro estudio");
  });

  it("PATCH ignora id en clientes, casos y agentes", async () => {
    const client = await patchClient(
      jsonRequest("/api/clients/cli-andinas", "PATCH", { id: "cli-otro", name: "Andinas renombrada" }),
      routeCtx({ id: "cli-andinas" }),
    );
    expect((await client.json()).client.id).toBe("cli-andinas");
    const matter = await patchCase(
      jsonRequest("/api/cases/mat-0142", "PATCH", { id: "mat-otro", firmId: "firm-otro", tag: "Nuevo tag" }),
      routeCtx({ id: "mat-0142" }),
    );
    expect((await matter.json()).case.id).toBe("mat-0142");
    expect((await memoryStore.getCase("firm-otro", "mat-otro"))?.tag).toBe("Caso ajeno");
    const agent = await patchAgent(
      jsonRequest("/api/agents/agt-plazos", "PATCH", { id: "agt-x", firmId: "firm-otro", slug: "otro", name: "Vigía" }),
      routeCtx({ id: "agt-plazos" }),
    );
    const saved = (await agent.json()).agent;
    expect(saved).toMatchObject({ id: "agt-plazos", firmId: DEMO_FIRM_ID, slug: "vigilante-plazos", name: "Vigía" });
  });

  it("POST /api/meetings no permite fijar id, firmId ni createdBy", async () => {
    const first = await (await postMeeting(jsonRequest("/api/meetings", "POST", { title: "Original" }))).json();
    const response = await postMeeting(
      jsonRequest("/api/meetings", "POST", {
        id: first.meeting.id,
        firmId: "firm-otro",
        createdBy: "usr-otro-socio",
        title: "Intento de sobrescribir",
      }),
    );
    expect(response.status).toBe(201);
    const second = (await response.json()).meeting;
    expect(second.id).not.toBe(first.meeting.id);
    expect(second.firmId).toBe(DEMO_FIRM_ID);
    expect(second.createdBy).toBe("usr-elena");
    const original = await memoryStore.getMeeting({ firmId: DEMO_FIRM_ID, userId: "usr-elena", privileged: true }, first.meeting.id);
    expect(original?.title).toBe("Original");
  });

  it("PATCH /api/meetings no cambia de estudio ni acepta un caso ajeno", async () => {
    const created = await (await postMeeting(jsonRequest("/api/meetings", "POST", { title: "Reunión" }))).json();
    const id = created.meeting.id;
    const foreignCase = await patchMeeting(
      jsonRequest(`/api/meetings/${id}`, "PATCH", { caseId: "mat-otro" }),
      routeCtx({ id }),
    );
    expect(foreignCase.status).toBe(400);
    const ok = await patchMeeting(
      jsonRequest(`/api/meetings/${id}`, "PATCH", { firmId: "firm-otro", summary: "Resumen" }),
      routeCtx({ id }),
    );
    expect((await ok.json()).meeting).toMatchObject({ firmId: DEMO_FIRM_ID, summary: "Resumen" });
  });
});
