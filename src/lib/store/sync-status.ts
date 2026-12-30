import { useSyncExternalStore } from "react";
import type { LoadStatus } from "@/components/ui/LoadState";

/**
 * Estado de la sincronización con el servidor de un store (casos y clientes,
 * plazos). Sirve para no confundir «aún cargando» con «no hay datos».
 */
export function createSyncTracker() {
  let status: LoadStatus = "loading";
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get: () => status,
    set(next: LoadStatus) {
      if (next === status) return;
      status = next;
      listeners.forEach((listener) => listener());
    },
    useStatus: () => useSyncExternalStore(subscribe, () => status, () => "loading" as LoadStatus),
  };
}
