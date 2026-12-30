import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ role: "socio" as string }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/AuthProvider", () => ({
  useAuth: () => ({ ready: true, session: { id: "usr-elena", firmId: "firm-vargas", role: auth.role } }),
}));
vi.mock("@/lib/store/ops", () => ({ useOps: () => ({ refreshDeadlines: async () => {} }) }));
vi.mock("@/lib/store/workspace", () => ({ useWorkspace: () => ({ cases: [] }) }));

import { EquipoIaView } from "../src/components/equipo/EquipoIaView";
import { visibleAgents } from "../src/lib/agents/overview";
import { IDEAS } from "../src/lib/agents/studio";
import type { Session } from "../src/lib/auth/session";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { createSyncTracker } from "../src/lib/store/sync-status";

const session = (over: Partial<Session> = {}): Session => ({
  id: "usr-elena",
  firmId: DEMO_FIRM_ID,
  email: "elena.vargas@estudio.pe",
  name: "Elena Vargas",
  role: "socio",
  roleLabel: "Socio",
  firm: "Estudio",
  ...over,
});

describe("Equipo IA: carga, vacío y plantillas", () => {
  beforeEach(() => {
    auth.role = "socio";
  });

  it("mientras carga muestra esqueleto y plantillas, nunca el estado vacío", () => {
    const html = renderToStaticMarkup(<EquipoIaView waitForServer />);
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Aún no tienes agentes");
    for (const idea of IDEAS) expect(html).toContain(idea.name);
    expect(html).toContain(`/equipo-ia/nuevo?plantilla=${IDEAS[0].key}`);
  });

  it("con cero agentes confirmados muestra el vacío y las plantillas", () => {
    const html = renderToStaticMarkup(<EquipoIaView initial={{ agents: [], ai: { available: false, models: null } }} />);
    expect(html).toContain("Aún no tienes agentes propios");
    expect(html).not.toContain('aria-busy="true"');
    expect(html.match(/Usar plantilla/g)?.length).toBeGreaterThanOrEqual(IDEAS.length);
  });

  it("con agentes del servidor pinta las tarjetas de inmediato y mantiene las plantillas", async () => {
    const payload = await visibleAgents(session());
    expect(payload.agents.length).toBeGreaterThan(0);
    const html = renderToStaticMarkup(<EquipoIaView initial={payload} />);
    expect(html.match(/data-agent-card/g)?.length).toBe(payload.agents.length);
    expect(html).toContain("Plantillas listas para usar");
    expect(html).toContain("Ya está en tu equipo");
  });

  it("quien no administra ve las plantillas sin el botón de crear", () => {
    auth.role = "practicante";
    const html = renderToStaticMarkup(<EquipoIaView initial={{ agents: [], ai: { available: false, models: null } }} />);
    expect(html).toContain(IDEAS[0].name);
    expect(html).not.toContain("Usar plantilla");
  });
});

describe("visibleAgents", () => {
  beforeEach(() => resetMemoryStore());

  it("respeta la firma y oculta los agentes personales de otros", async () => {
    const [first] = await memoryStore.listAgents(DEMO_FIRM_ID);
    await memoryStore.upsertAgent({ ...first, id: "agt-personal-mateo", name: "De Mateo", ownerId: "usr-mateo" });
    const elena = await visibleAgents(session());
    expect(elena.agents.some((agent) => agent.id === "agt-personal-mateo")).toBe(false);
    const mateo = await visibleAgents(session({ id: "usr-mateo", role: "abogado" }));
    expect(mateo.agents.some((agent) => agent.id === "agt-personal-mateo")).toBe(true);
    const other = await visibleAgents(session({ id: "usr-x", firmId: "firm-otro" }));
    expect(other.agents.every((agent) => agent.firmId === "firm-otro")).toBe(true);
  });
});

describe("createSyncTracker", () => {
  it("empieza cargando y cambia de estado", () => {
    const tracker = createSyncTracker();
    expect(tracker.get()).toBe("loading");
    tracker.set("error");
    expect(tracker.get()).toBe("error");
  });
});
