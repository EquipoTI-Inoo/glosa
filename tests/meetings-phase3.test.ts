import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { hashExtensionToken } from "../src/lib/auth/api";
import { meetingExamples } from "../src/lib/data/meetings";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { analyzeMeetingHeuristic } from "../src/lib/meetings/analyze";
import { analyzeAndMaybeSave, saveMeeting } from "../src/lib/meetings/service";

describe("reuniones, tokens y extensión", () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it("analiza una transcripción con el heurístico mejorado", async () => {
    const analysis = analyzeMeetingHeuristic(meetingExamples[0].text);
    expect(analysis.provider).toBe("heuristic");
    expect(analysis.summary.length).toBeGreaterThan(10);
    expect(analysis.agreements.length).toBeGreaterThan(0);
    expect(analysis.email).toMatch(/minuta/i);
    const remote = await analyzeAndMaybeSave({ text: meetingExamples[0].text });
    expect(remote.analysis.agreements[0]?.owner).toBeTruthy();
  });

  it("persiste la reunión y dispara meeting.pending_minutes", async () => {
    const scope = { firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false };
    const saved = await saveMeeting(
      scope,
      {
        title: "Negociación de arrendamiento",
        caseId: "mat-0142",
        transcript: meetingExamples[0].text,
        status: "draft",
        agreements: [{ id: "agr-1", text: "Enviar contrapropuesta", owner: "Mateo Ríos", dueDate: "2026-12-22" }],
      },
      { agents: "await" },
    );
    const listed = await memoryStore.listMeetings(scope);
    expect(listed.some((item) => item.id === saved.id)).toBe(true);
    const runs = await memoryStore.listAgentRuns(DEMO_FIRM_ID, "agt-minutas");
    expect(runs.some((run) => run.triggerType === "event")).toBe(true);
    const pending = await memoryStore.listAgentProposals(DEMO_FIRM_ID, "pending");
    expect(pending.some((item) => item.agentId === "agt-minutas")).toBe(true);
  });

  it("crea, valida y revoca un token de extensión", async () => {
    const raw = "lexia_token_de_prueba";
    const created = await memoryStore.createExtensionToken({
      id: "tok-1",
      firmId: "firm-vargas",
      userId: "usr-elena",
      label: "Chrome",
      tokenHash: hashExtensionToken(raw),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    });
    const found = await memoryStore.findExtensionTokenByHash(hashExtensionToken(raw));
    expect(found?.id).toBe(created.id);
    expect(await memoryStore.revokeExtensionToken("tok-1", "usr-elena")).toBe(true);
    const revoked = await memoryStore.findExtensionTokenByHash(hashExtensionToken(raw));
    expect(revoked?.revokedAt).toBeTruthy();
  });

  it("guarda un clip como nota del caso", async () => {
    const note = await memoryStore.createNote(DEMO_FIRM_ID, {
      id: "note-clip",
      caseId: "mat-0064",
      authorId: "usr-elena",
      body: "Clip web: Resolución\nhttps://example.pe/res\nTexto de la resolución",
      createdAt: new Date().toISOString(),
    });
    const notes = await memoryStore.listNotes(DEMO_FIRM_ID, "mat-0064");
    expect(notes[0]?.id).toBe(note.id);
    expect(notes[0]?.body).toContain("https://example.pe/res");
  });

  it("valida la estructura del manifest MV3", () => {
    const manifest = JSON.parse(readFileSync(path.resolve("chrome-extension/manifest.json"), "utf8")) as {
      manifest_version: number;
      background: { service_worker: string };
      side_panel: { default_path: string };
      content_scripts: Array<{ matches: string[]; js: string[] }>;
    };
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.background.service_worker).toBe("background.js");
    expect(manifest.side_panel.default_path).toBe("sidepanel.html");
    const meetingScript = manifest.content_scripts.find((item) => item.js.includes("content-meetings.js"));
    expect(meetingScript?.matches).toEqual(expect.arrayContaining(["https://meet.google.com/*", "https://*.zoom.us/*"]));
    for (const file of [
      "background.js",
      "sidepanel.html",
      "sidepanel.js",
      "sidepanel.css",
      "content-clipper.js",
      "content-meetings.js",
      "README.md",
      "icons/icon16.png",
      "icons/icon48.png",
      "icons/icon128.png",
    ]) {
      expect(readFileSync(path.resolve("chrome-extension", file)).byteLength).toBeGreaterThan(10);
    }
  });
});
