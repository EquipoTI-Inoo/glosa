import { describe, expect, it } from "vitest";
import { casePrimaryLabel, caseSearchHaystack, normalizeMatter } from "../src/lib/cases/display";
import { clients } from "../src/lib/data/clients";
import { matters } from "../src/lib/data/matters";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";

describe("modelo Clientes → Casos", () => {
  it("enlaza cada caso demo con un cliente, un tag y la parte representada", () => {
    expect(clients.length).toBeGreaterThanOrEqual(4);
    expect(matters).toHaveLength(5);
    for (const matter of matters) {
      const client = clients.find((item) => item.id === matter.clientId);
      expect(client).toBeTruthy();
      expect(matter.client).toBe(client?.name);
      expect(matter.tag.length).toBeGreaterThan(0);
      expect(matter.representedParty).toBeTruthy();
      expect(casePrimaryLabel(matter)).toBe(`${matter.tag} · ${matter.client}`);
    }
  });

  it("permite buscar por cliente, tag, parte o expediente", () => {
    const desalojo = matters.find((item) => item.id === "mat-0064");
    expect(desalojo).toBeTruthy();
    const haystack = caseSearchHaystack(desalojo!);
    expect(haystack).toContain("desalojo");
    expect(haystack).toContain("costa verde");
    expect(haystack).toContain("demandante");
    expect(haystack).toContain("exp-2026-0064");
  });

  it("persiste clientes y casos en el fallback de memoria", async () => {
    resetMemoryStore();
    const listed = await memoryStore.listCases(DEMO_FIRM_ID);
    expect(listed[0]?.clientId).toBeTruthy();
    const created = await memoryStore.upsertClient(DEMO_FIRM_ID, {
      id: "cli-nuevo",
      name: "Rosa Quispe Huamán",
      taxId: "45678912",
      kind: "Persona Natural",
      contact: "Rosa Quispe",
      email: "rosa.quispe@correo.pe",
      phone: "+51 999 111 222",
      notes: "Persona natural",
      updatedAt: "2026-12-27",
    });
    expect(created.kind).toBe("Persona Natural");
    const matter = normalizeMatter({
      id: "mat-nuevo",
      title: "Nulidad de sanción",
      tag: "Nulidad Sunafil",
      clientId: created.id,
      client: created.name,
      representedParty: "Denunciado",
      code: "EXP-2026-0200",
    });
    const saved = await memoryStore.upsertCase(DEMO_FIRM_ID, matter);
    expect(saved.tag).toBe("Nulidad Sunafil");
    expect(saved.representedParty).toBe("Denunciado");
    expect(casePrimaryLabel(saved)).toBe("Nulidad Sunafil · Rosa Quispe Huamán");
  });
});
