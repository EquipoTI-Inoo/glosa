import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { GET as getCase, PATCH as patchCase } from "../src/app/api/cases/[id]/route";
import { GET as listCases } from "../src/app/api/cases/route";
import { GET as getClient } from "../src/app/api/clients/[id]/route";
import { GET as getFile } from "../src/app/api/files/[id]/route";
import { POST as postDeadline } from "../src/app/api/deadlines/route";
import { GET as getMeeting, PATCH as patchMeeting } from "../src/app/api/meetings/[id]/route";
import { GET as listMeetings } from "../src/app/api/meetings/route";
import { GET as listProposals } from "../src/app/api/agents/proposals/route";
import { POST as runAgentRoute } from "../src/app/api/agents/[id]/run/route";
import { GET as listAgents } from "../src/app/api/agents/route";
import { DELETE as revokeToken } from "../src/app/api/extension/tokens/route";
import { hashExtensionToken } from "../src/lib/auth/api";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { saveMeeting } from "../src/lib/meetings/service";
import { jsonRequest, loginAs, routeCtx, seedSecondFirm } from "./helpers/http";

describe("C5 · aislamiento por estudio (firmId)", () => {
  let otherFirm: string;

  beforeEach(async () => {
    resetMemoryStore();
    jar.clear();
    otherFirm = await seedSecondFirm();
  });

  it("el almacén no devuelve ni escribe datos de otro estudio", async () => {
    const mine = await memoryStore.listCases(DEMO_FIRM_ID);
    const theirs = await memoryStore.listCases(otherFirm);
    expect(mine.some((item) => item.id === "mat-otro")).toBe(false);
    expect(theirs.map((item) => item.id)).toEqual(["mat-otro"]);
    expect(await memoryStore.getCase(DEMO_FIRM_ID, "mat-otro")).toBeNull();
    expect(await memoryStore.getClient(otherFirm, "cli-andinas")).toBeNull();
    await expect(
      memoryStore.upsertCase(DEMO_FIRM_ID, { ...theirs[0], title: "Secuestro" }),
    ).rejects.toThrow(/otro estudio/);
    await expect(
      memoryStore.createNote(DEMO_FIRM_ID, { id: "n1", caseId: "mat-otro", authorId: null, body: "x", createdAt: "" }),
    ).rejects.toThrow();
    expect(await memoryStore.listDeadlines(otherFirm)).toHaveLength(0);
    expect(await memoryStore.listAgents(otherFirm)).toHaveLength(0);
  });

  it("la API responde 404 a un caso o cliente de otro estudio y no lo lista", async () => {
    await loginAs(jar, "usr-otro-socio");
    const listed = await (await listCases(jsonRequest("/api/cases", "GET"))).json();
    expect(listed.cases.map((item: { id: string }) => item.id)).toEqual(["mat-otro"]);

    expect((await getCase(jsonRequest("/api/cases/mat-0142", "GET"), routeCtx({ id: "mat-0142" }))).status).toBe(404);
    expect(
      (await patchCase(jsonRequest("/api/cases/mat-0142", "PATCH", { title: "x" }), routeCtx({ id: "mat-0142" }))).status,
    ).toBe(404);
    expect((await getClient(jsonRequest("/api/clients/cli-andinas", "GET"), routeCtx({ id: "cli-andinas" }))).status).toBe(404);
    const deadline = await postDeadline(
      jsonRequest("/api/deadlines", "POST", { caseId: "mat-0142", title: "Plazo ajeno", dueDate: "2027-01-10" }),
    );
    expect(deadline.status).toBe(404);
  });

  it("los archivos de otro estudio responden 404", async () => {
    await memoryStore.createDocument(DEMO_FIRM_ID, {
      id: "doc-demo",
      caseId: "mat-0142",
      originalName: "contrato.pdf",
      storedName: "no-existe.pdf",
      mime: "application/pdf",
      size: 10,
      createdAt: new Date().toISOString(),
    });
    await loginAs(jar, "usr-otro-socio");
    const response = await getFile(jsonRequest("/api/files/doc-demo", "GET"), routeCtx({ id: "doc-demo" }));
    expect(response.status).toBe(404);
  });

  it("agentes y propuestas quedan dentro de su estudio", async () => {
    await loginAs(jar, "usr-otro-socio");
    const agents = await (await listAgents()).json();
    expect(agents.agents).toHaveLength(0);
    const proposals = await (await listProposals(jsonRequest("/api/agents/proposals", "GET"))).json();
    expect(proposals.proposals).toHaveLength(0);
    const run = await runAgentRoute(jsonRequest("/api/agents/agt-plazos/run", "POST"), routeCtx({ id: "agt-plazos" }));
    expect(run.status).toBe(404);
  });

  it("los tokens de extensión son del usuario y llevan su estudio", async () => {
    await memoryStore.createExtensionToken({
      id: "tok-elena",
      firmId: DEMO_FIRM_ID,
      userId: "usr-elena",
      label: "Chrome",
      tokenHash: hashExtensionToken("lexia_token_elena"),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    });
    await loginAs(jar, "usr-otro-socio");
    const response = await revokeToken(jsonRequest("/api/extension/tokens?id=tok-elena", "DELETE"));
    expect(response.status).toBe(404);
    // Con el token Bearer de Elena se ven solo los casos de su estudio.
    jar.clear();
    const viaToken = await listCases(
      jsonRequest("/api/cases", "GET", undefined, { authorization: "Bearer lexia_token_elena" }),
    );
    const data = await viaToken.json();
    expect(data.cases.some((item: { id: string }) => item.id === "mat-otro")).toBe(false);
    expect(data.cases.length).toBeGreaterThan(0);
  });
});

describe("C5 · reuniones por dueño", () => {
  beforeEach(() => {
    resetMemoryStore();
    jar.clear();
  });

  it("otro abogado no ve ni edita la reunión; el socio del estudio sí", async () => {
    const meeting = await saveMeeting(
      { firmId: DEMO_FIRM_ID, userId: "usr-lucia", privileged: false },
      { title: "Reunión privada", caseId: "mat-0064", transcript: "Notas", status: "final" },
      { agents: "skip" },
    );

    await loginAs(jar, "usr-mateo");
    expect((await getMeeting(jsonRequest(`/api/meetings/${meeting.id}`, "GET"), routeCtx({ id: meeting.id }))).status).toBe(404);
    const patch = await patchMeeting(
      jsonRequest(`/api/meetings/${meeting.id}`, "PATCH", { summary: "pisada" }),
      routeCtx({ id: meeting.id }),
    );
    expect(patch.status).toBe(404);
    const listed = await (await listMeetings(jsonRequest("/api/meetings", "GET"))).json();
    expect(listed.meetings.some((item: { id: string }) => item.id === meeting.id)).toBe(false);

    await loginAs(jar, "usr-elena");
    const asPartner = await getMeeting(jsonRequest(`/api/meetings/${meeting.id}`, "GET"), routeCtx({ id: meeting.id }));
    expect(asPartner.status).toBe(200);

    await loginAs(jar, "usr-lucia");
    const asOwner = await patchMeeting(
      jsonRequest(`/api/meetings/${meeting.id}`, "PATCH", { summary: "Minuta final" }),
      routeCtx({ id: meeting.id }),
    );
    expect(asOwner.status).toBe(200);
    expect((await asOwner.json()).meeting.summary).toBe("Minuta final");
  });

  it("un socio de otro estudio no ve la reunión", async () => {
    await seedSecondFirm();
    const meeting = await saveMeeting(
      { firmId: DEMO_FIRM_ID, userId: "usr-elena", privileged: true },
      { title: "Reunión del estudio", caseId: "mat-0142" },
      { agents: "skip" },
    );
    await loginAs(jar, "usr-otro-socio");
    expect((await getMeeting(jsonRequest(`/api/meetings/${meeting.id}`, "GET"), routeCtx({ id: meeting.id }))).status).toBe(404);
  });
});
