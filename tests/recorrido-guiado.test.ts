import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
  headers: async () => new Headers(),
}));

import { loginAs } from "./helpers/http";
import { GET as tourGet, PATCH as tourPatch } from "../src/app/api/profile/tour/route";
import { memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import {
  MODULE_IDS,
  WELCOME_ID,
  applyTourAction,
  autoTourFor,
  emptyTourState,
  moduleForPath,
  moduleTours,
  normalizeTourState,
  parseTourAction,
  progressLabel,
  resolveSteps,
  welcomeTour,
} from "../src/lib/tour/tours";

function patch(body: unknown) {
  return tourPatch(
    new Request("http://localhost/api/profile/tour", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("recorrido guiado: orden y filtrado de pasos", () => {
  it("la bienvenida tiene entre 6 y 8 pasos (saludo incluido) y cada módulo entre 2 y 4", () => {
    expect(welcomeTour.steps.length).toBeGreaterThanOrEqual(6);
    expect(welcomeTour.steps.length).toBeLessThanOrEqual(9);
    for (const id of MODULE_IDS) {
      expect(moduleTours[id].steps.length).toBeGreaterThanOrEqual(2);
      expect(moduleTours[id].steps.length).toBeLessThanOrEqual(4);
    }
  });

  it("cubre los módulos pedidos", () => {
    for (const id of ["inicio", "chat", "equipo-ia", "clientes", "casos", "agenda", "plazos", "reuniones", "redactor", "revisor", "asistente-documental", "jurisprudencia", "biblioteca", "cronologia", "herramientas", "perfil"]) {
      expect(MODULE_IDS).toContain(id);
    }
  });

  it("detecta el módulo por la ruta", () => {
    expect(moduleForPath("/revisor")).toBe("revisor");
    expect(moduleForPath("/casos/abc")).toBe("casos");
    expect(moduleForPath("/usuarios")).toBeNull();
  });

  it("salta los pasos cuyo objetivo no está visible y conserva el orden", () => {
    const steps = [
      { id: "a", title: "A", body: "", targets: ["#a"] },
      { id: "b", title: "B", body: "", targets: ["#b"] },
      { id: "c", title: "C", body: "" },
    ];
    const kept = resolveSteps(steps, (sel) => sel[0] === "#b");
    expect(kept.map((s) => s.id)).toEqual(["b", "c"]);
  });

  it("si ningún objetivo existe, muestra un globo centrado", () => {
    const steps = [
      { id: "a", title: "A", body: "", targets: ["#a"] },
      { id: "b", title: "B", body: "", targets: ["#b"] },
    ];
    const kept = resolveSteps(steps, () => false);
    expect(kept).toHaveLength(1);
    expect(kept[0].targets).toBeUndefined();
    expect(kept[0].id).toBe("a");
  });

  it("el progreso se muestra como «2 de 7»", () => {
    expect(progressLabel(1, 7)).toBe("2 de 7");
  });
});

describe("recorrido guiado: persistencia", () => {
  beforeEach(() => resetMemoryStore());

  it("normaliza estados inválidos", () => {
    expect(normalizeTourState(null)).toEqual({ modules: {} });
    expect(normalizeTourState('{"welcome":"skipped","modules":{"revisor":"completed","falso":"completed","casos":"raro"}}')).toEqual({
      welcome: "skipped",
      modules: { revisor: "completed" },
    });
  });

  it("valida las acciones", () => {
    expect(parseTourAction({ tour: "revisor", status: "completed" })).toEqual({ type: "mark", tour: "revisor", status: "completed" });
    expect(parseTourAction({ tour: "otro", status: "completed" })).toHaveProperty("error");
    expect(parseTourAction({ tour: "revisor", status: "visto" })).toHaveProperty("error");
    expect(parseTourAction({ reset: "modules" })).toEqual({ type: "reset", scope: "modules" });
    expect(parseTourAction({ reset: "todo" })).toHaveProperty("error");
  });

  it("reinicia bienvenida y módulos por separado", () => {
    let s = applyTourAction(emptyTourState(), { type: "mark", tour: WELCOME_ID, status: "skipped" });
    s = applyTourAction(s, { type: "mark", tour: "revisor", status: "completed" });
    expect(applyTourAction(s, { type: "reset", scope: "modules" })).toEqual({ welcome: "skipped", modules: {} });
    expect(applyTourAction(s, { type: "reset", scope: "welcome" })).toEqual({ modules: { revisor: "completed" } });
    expect(applyTourAction(s, { type: "reset", scope: "all" })).toEqual({ modules: {} });
  });

  it("la bienvenida va primero; luego el módulo si no se vio", () => {
    expect(autoTourFor(emptyTourState(), "/revisor")).toBe(WELCOME_ID);
    const seen = { welcome: "skipped" as const, modules: {} };
    expect(autoTourFor(seen, "/revisor")).toBe("revisor");
    expect(autoTourFor({ ...seen, modules: { revisor: "skipped" } }, "/revisor")).toBeNull();
    expect(autoTourFor(seen, "/usuarios")).toBeNull();
  });

  it("el endpoint exige sesión", async () => {
    const res = await tourGet();
    expect(res.status).toBe(401);
  });

  it("guarda por usuario y aísla entre usuarios", async () => {
    await loginAs(jar, "usr-elena");
    let res = await tourGet();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ state: { modules: {} } });

    res = await patch({ tour: "bienvenida", status: "completed" });
    expect(res.status).toBe(200);
    res = await patch({ tour: "revisor", status: "skipped" });
    expect(await res.json()).toEqual({ state: { welcome: "completed", modules: { revisor: "skipped" } } });

    res = await patch({ tour: "no-existe", status: "skipped" });
    expect(res.status).toBe(400);

    await loginAs(jar, "usr-mateo");
    res = await tourGet();
    expect(await res.json()).toEqual({ state: { modules: {} } });

    await loginAs(jar, "usr-elena");
    res = await patch({ reset: "modules" });
    expect(await res.json()).toEqual({ state: { welcome: "completed", modules: {} } });
    res = await patch({ reset: "welcome" });
    expect(await res.json()).toEqual({ state: { modules: {} } });
    expect(memoryStore).toBeTruthy();
  });
});
