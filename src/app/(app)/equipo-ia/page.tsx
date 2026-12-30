import { Suspense } from "react";
import { EquipoIaView } from "@/components/equipo/EquipoIaView";
import { visibleAgents, type AgentsPayload } from "@/lib/agents/overview";
import { getRequestSession } from "@/lib/auth/server";

/**
 * Los agentes se leen en el servidor y llegan en el mismo HTML/RSC de la página:
 * al montar no hay que esperar a /api/auth/me ni a /api/agents. Mientras se
 * resuelven, el armazón estático muestra el esqueleto y las plantillas.
 */
async function WithAgents() {
  let initial: AgentsPayload | null = null;
  try {
    const session = await getRequestSession();
    if (session) initial = await visibleAgents(session);
  } catch {
    // Si falla, la vista los pide a la API y muestra el error con «Reintentar».
    initial = null;
  }
  return <EquipoIaView initial={initial} />;
}

export default function EquipoIaPage() {
  return (
    <Suspense fallback={<EquipoIaView waitForServer />}>
      <WithAgents />
    </Suspense>
  );
}
