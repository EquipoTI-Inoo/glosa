"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/lib/store/workspace";

/**
 * El contexto de expediente sigue la ruta:
 * - /casos/[id]: el contexto pasa a ser ese caso.
 * - /clientes/[id]: si el contexto actual no pertenece a ese cliente, se limpia.
 * - otras pantallas: se respeta la elección explícita del usuario (incluido «Sin expediente»).
 */
export function MatterRouteSync() {
  const pathname = usePathname();
  const { cases, clients, contextMatter, setActiveMatterId, clearActiveMatter } = useWorkspace();
  useEffect(() => {
    const caseId = pathname.match(/^\/casos\/([^/?#]+)/)?.[1];
    if (caseId) {
      const id = decodeURIComponent(caseId);
      if (cases.some((matter) => matter.id === id) && contextMatter?.id !== id) setActiveMatterId(id);
      return;
    }
    const clientId = pathname.match(/^\/clientes\/([^/?#]+)/)?.[1];
    if (clientId) {
      const id = decodeURIComponent(clientId);
      if (!clients.some((client) => client.id === id)) return;
      const current = contextMatter;
      if (current && current.clientId !== id) clearActiveMatter();
    }
  }, [pathname, cases, clients, contextMatter, setActiveMatterId, clearActiveMatter]);

  return null;
}
