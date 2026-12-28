import { beforeEach, describe, expect, it } from "vitest";
import { decideProposal, emitAgentEvent, runAgent } from "../src/lib/agents/engine";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";

// Fecha fija inyectada: los plazos de ejemplo están alrededor del 27/12/2026.
const clock = { today: "2026-12-27" };
const FIRM = DEMO_FIRM_ID;

describe("motor de agentes internos", () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it("en autonomía observe no crea propuestas", async () => {
    const agent = await memoryStore.getAgent(FIRM, "agt-plazos");
    expect(agent).toBeTruthy();
    await memoryStore.upsertAgent({ ...agent!, autonomy: "observe" });
    const result = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    expect(result.skipped).toBe(false);
    if (result.skipped) return;
    expect(result.proposals).toHaveLength(0);
    expect(result.observed).toBeGreaterThan(0);
    expect(await memoryStore.listAgentProposals(FIRM, "pending")).toHaveLength(0);
  });

  it("respeta el daily_limit del agente", async () => {
    const agent = await memoryStore.getAgent(FIRM, "agt-plazos");
    await memoryStore.upsertAgent({ ...agent!, dailyLimit: 1 });
    const first = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    expect(first.skipped).toBe(false);
    const second = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    expect(second.skipped).toBe(true);
    if (second.skipped) expect(second.reason).toMatch(/límite diario/i);
  });

  it("aprueba una propuesta con edición y crea el plazo", async () => {
    const result = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    expect(result.skipped).toBe(false);
    if (result.skipped) return;
    const proposal = result.proposals[0];
    expect(proposal).toBeTruthy();
    const before = (await memoryStore.listDeadlines(FIRM)).length;
    const decided = await decideProposal({
      firmId: FIRM,
      id: proposal.id,
      decision: "approve",
      reviewerId: "usr-elena",
      edits: {
        title: "Recordatorio editado por el socio",
        payload: { title: "Impulso editado", dueDate: "2026-12-29" },
      },
      clock,
    });
    expect(decided.status).toBe("executed");
    expect(decided.title).toBe("Recordatorio editado por el socio");
    const after = await memoryStore.listDeadlines(FIRM);
    expect(after.length).toBe(before + 1);
    expect(after.some((item) => item.title === "Impulso editado")).toBe(true);
  });

  it("emite case.created y document.uploaded hacia los agentes suscritos", async () => {
    const created = await emitAgentEvent(
      FIRM,
      { type: "case.created", payload: { caseId: "mat-0142", clientId: "cli-andinas" } },
      clock,
    );
    expect(created.length).toBeGreaterThan(0);
    const uploaded = await emitAgentEvent(
      FIRM,
      { type: "document.uploaded", payload: { caseId: "mat-0142", originalName: "demanda.pdf" } },
      clock,
    );
    expect(uploaded.length).toBeGreaterThan(0);
    const runs = await memoryStore.listAgentRuns(FIRM);
    expect(runs.some((run) => run.triggerType === "event")).toBe(true);
    const pending = await memoryStore.listAgentProposals(FIRM, "pending");
    expect(pending.length).toBeGreaterThan(0);
  });
});
