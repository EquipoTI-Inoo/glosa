import { beforeEach, describe, expect, it } from "vitest";
import { applyProposalAction, decideProposal, runAgent } from "../src/lib/agents/engine";
import type { AgentProposalRecord } from "../src/lib/agents/types";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { ConflictError, NotFoundError } from "../src/lib/http";
import { estimateCostUsd, parseUsage } from "../src/lib/llm/anthropic";
import { limaDate, limaToday } from "../src/lib/time";

const FIRM = DEMO_FIRM_ID;
const clock = { today: "2026-12-27" };

function proposal(partial: Partial<AgentProposalRecord>): AgentProposalRecord {
  return {
    id: "prp-test",
    firmId: FIRM,
    agentId: "agt-plazos",
    runId: null,
    caseId: "mat-0142",
    clientId: null,
    title: "Propuesta de prueba",
    description: "",
    actionType: "case_note",
    payload: {},
    status: "pending",
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date().toISOString(),
    ...partial,
  };
}

describe("A1 · fecha dinámica en America/Lima", () => {
  it("convierte el instante a la fecha calendario de Lima (UTC−5)", () => {
    // 03:00 UTC del 28 = 22:00 del 27 en Lima.
    expect(limaDate(new Date("2026-12-28T03:00:00Z"))).toBe("2026-12-27");
    expect(limaDate(new Date("2026-12-28T05:30:00Z"))).toBe("2026-12-28");
    expect(limaToday(new Date("2027-03-01T04:59:00Z"))).toBe("2027-02-28");
  });

  it("no usa una fecha fija: el reloj inyectado cambia los plazos detectados", async () => {
    const inWindow = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    if (inWindow.skipped) throw new Error("debía correr");
    expect(inWindow.proposals.length).toBeGreaterThan(0);
    resetMemoryStore();
    const muchLater = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock: { today: "2030-01-01" } });
    if (muchLater.skipped) throw new Error("debía correr");
    expect(muchLater.proposals).toHaveLength(0);
  });
});

describe("M2 · sin datos demo en el Secretario de Minutas", () => {
  it("sin reuniones pendientes no genera propuestas", async () => {
    const result = await runAgent(FIRM, "agt-minutas", { triggerType: "manual", clock });
    if (result.skipped) throw new Error("debía correr");
    expect(result.proposals).toHaveLength(0);
  });
});

describe("M1 · costo con el usage real", () => {
  it("lee input_tokens/output_tokens y calcula el costo por modelo", () => {
    const usage = parseUsage({ input_tokens: 1000, output_tokens: 500 });
    expect(usage).toEqual({ inputTokens: 1000, outputTokens: 500 });
    expect(estimateCostUsd("claude-haiku-4-5", usage)).toBeCloseTo(0.0035, 6);
    expect(estimateCostUsd("claude-sonnet-4-5", usage)).toBeCloseTo(0.0105, 6);
    expect(estimateCostUsd("claude-sonnet-4-5", null)).toBe(0);
    expect(parseUsage(undefined)).toBeNull();
  });

  it("el motor determinista no inventa tokens ni costo", async () => {
    const result = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    if (result.skipped) throw new Error("debía correr");
    expect(result.run.tokensIn).toBe(0);
    expect(result.run.estimatedCostUsd).toBe(0);
  });
});

describe("M3 · decideProposal atómica", () => {
  beforeEach(() => resetMemoryStore());

  it("dos aprobaciones simultáneas ejecutan la acción una sola vez", async () => {
    const run = await runAgent(FIRM, "agt-plazos", { triggerType: "manual", clock });
    if (run.skipped) throw new Error("debía correr");
    const target = run.proposals[0];
    const before = (await memoryStore.listDeadlines(FIRM)).length;
    const results = await Promise.allSettled([
      decideProposal({ firmId: FIRM, id: target.id, decision: "approve", reviewerId: "usr-elena", clock }),
      decideProposal({ firmId: FIRM, id: target.id, decision: "approve", reviewerId: "usr-mateo", clock }),
    ]);
    const fulfilled = results.filter((item) => item.status === "fulfilled");
    const rejected = results.filter((item) => item.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ConflictError);
    expect((await memoryStore.listDeadlines(FIRM)).length).toBe(before + 1);
  });

  it("una propuesta ya decidida responde conflicto y una inexistente, no encontrada", async () => {
    await memoryStore.upsertAgentProposal(proposal({ id: "prp-1" }));
    await decideProposal({ firmId: FIRM, id: "prp-1", decision: "reject" });
    await expect(decideProposal({ firmId: FIRM, id: "prp-1", decision: "approve" })).rejects.toBeInstanceOf(ConflictError);
    await expect(decideProposal({ firmId: FIRM, id: "no-existe", decision: "approve" })).rejects.toBeInstanceOf(NotFoundError);
    // Otro estudio no puede decidir la propuesta.
    await memoryStore.upsertAgentProposal(proposal({ id: "prp-2" }));
    await expect(decideProposal({ firmId: "firm-otro", id: "prp-2", decision: "approve" })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("M4 · acciones que no pueden ejecutarse quedan fallidas", () => {
  beforeEach(() => resetMemoryStore());

  it("sin caso la propuesta queda en failed, no en executed", async () => {
    await memoryStore.upsertAgentProposal(proposal({ id: "prp-sin-caso", caseId: null }));
    const decided = await decideProposal({ firmId: FIRM, id: "prp-sin-caso", decision: "approve" });
    expect(decided.status).toBe("failed");
    expect(String(decided.payload.error)).toMatch(/caso/);
  });

  it("acciones o fechas inválidas del LLM no lanzan: devuelven el motivo", async () => {
    const badAction = await applyProposalAction(
      proposal({ actionType: "send_email" as AgentProposalRecord["actionType"] }),
    );
    expect(badAction.ok).toBe(false);
    const badDate = await applyProposalAction(
      proposal({ actionType: "create_deadline", payload: { dueDate: "viernes" } }),
    );
    expect(badDate).toEqual({ ok: false, error: expect.stringMatching(/AAAA-MM-DD/) });
    const otherFirmCase = await applyProposalAction(proposal({ firmId: "firm-otro" }));
    expect(otherFirmCase.ok).toBe(false);
  });
});
