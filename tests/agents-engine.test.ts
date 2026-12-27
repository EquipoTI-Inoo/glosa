import { beforeEach, describe, expect, it } from "vitest";
import { decideProposal, emitAgentEvent, runAgent } from "../src/lib/agents/engine";
import { memoryStore, resetMemoryStore } from "../src/lib/db/memory";

describe("motor de agentes internos", () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it("en autonomía observe no crea propuestas", async () => {
    const agent = await memoryStore.getAgent("agt-plazos");
    expect(agent).toBeTruthy();
    await memoryStore.upsertAgent({ ...agent!, autonomy: "observe" });
    const result = await runAgent("agt-plazos", { triggerType: "manual" });
    expect(result.skipped).toBe(false);
    if (result.skipped) return;
    expect(result.proposals).toHaveLength(0);
    expect(result.observed).toBeGreaterThan(0);
    expect(await memoryStore.listAgentProposals("pending")).toHaveLength(0);
  });

  it("respeta el daily_limit del agente", async () => {
    const agent = await memoryStore.getAgent("agt-plazos");
    await memoryStore.upsertAgent({ ...agent!, dailyLimit: 1 });
    const first = await runAgent("agt-plazos", { triggerType: "manual" });
    expect(first.skipped).toBe(false);
    const second = await runAgent("agt-plazos", { triggerType: "manual" });
    expect(second.skipped).toBe(true);
    if (second.skipped) expect(second.reason).toMatch(/límite diario/i);
  });

  it("aprueba una propuesta con edición y crea el plazo", async () => {
    const result = await runAgent("agt-plazos", { triggerType: "manual" });
    expect(result.skipped).toBe(false);
    if (result.skipped) return;
    const proposal = result.proposals[0];
    expect(proposal).toBeTruthy();
    const before = (await memoryStore.listDeadlines()).length;
    const decided = await decideProposal({
      id: proposal.id,
      decision: "approve",
      reviewerId: "usr-elena",
      edits: {
        title: "Recordatorio editado por el socio",
        payload: { title: "Impulso editado", dueDate: "2026-12-29" },
      },
    });
    expect(decided.status).toBe("executed");
    expect(decided.title).toBe("Recordatorio editado por el socio");
    const after = await memoryStore.listDeadlines();
    expect(after.length).toBe(before + 1);
    expect(after.some((item) => item.title === "Impulso editado")).toBe(true);
  });

  it("emite case.created y document.uploaded hacia los agentes suscritos", async () => {
    const created = await emitAgentEvent({
      type: "case.created",
      payload: { caseId: "mat-0142", clientId: "cli-andinas" },
    });
    expect(created.length).toBeGreaterThan(0);
    const uploaded = await emitAgentEvent({
      type: "document.uploaded",
      payload: { caseId: "mat-0142", originalName: "demanda.pdf" },
    });
    expect(uploaded.length).toBeGreaterThan(0);
    const runs = await memoryStore.listAgentRuns();
    expect(runs.some((run) => run.triggerType === "event")).toBe(true);
    const pending = await memoryStore.listAgentProposals("pending");
    expect(pending.length).toBeGreaterThan(0);
  });
});
