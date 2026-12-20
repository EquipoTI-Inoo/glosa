import { describe, expect, it } from "vitest";
import { planAgent, runMockAgent } from "../src/lib/llm/mock-agent";

describe("mock agent", () => {
  it("pide aprobación para revisar un contrato y cita fuentes", () => {
    const plan = planAgent({ message: "Revisar contrato de arrendamiento" });
    expect(plan.needsApproval).toBe(true);
    const result = runMockAgent({ message: "Revisar contrato de arrendamiento" });
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.content).toMatch(/hallazgo/i);
  });

  it("busca jurisprudencia con extractos citables", () => {
    const result = runMockAgent({ message: "Buscar jurisprudencia sobre arbitraje" });
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.content).toContain("[1]");
    expect(result.content.toLowerCase()).toContain("arbitraje");
  });
});
