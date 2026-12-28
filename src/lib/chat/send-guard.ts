/**
 * Evita envíos duplicados al chat.
 *
 * Un mismo encargo podía llegar dos veces a /api/chat por: Enter + clic casi simultáneos
 * (el estado `busy` de React aún no se había actualizado), el doble montaje de efectos en
 * StrictMode al consumir `pendingPrompt`, o una sugerencia pulsada mientras otra respuesta
 * seguía en curso. La guardia es síncrona (no depende de un re-render) y además ignora
 * el mismo texto repetido dentro de una ventana corta.
 */
export type SendGuard = {
  /** Devuelve true si se puede enviar `key` ahora; marca el envío como en curso. */
  tryAcquire(key: string, now?: number): boolean;
  /** Libera la guardia cuando la petición termina (con éxito o error). */
  release(): void;
  readonly inFlight: boolean;
};

export const DUPLICATE_WINDOW_MS = 1500;

export function normalizeSendKey(text: string) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

export function createSendGuard(windowMs = DUPLICATE_WINDOW_MS): SendGuard {
  let inFlight = false;
  let lastKey = "";
  let lastAt = Number.NEGATIVE_INFINITY;
  return {
    tryAcquire(key, now = Date.now()) {
      const normalized = normalizeSendKey(key);
      if (!normalized || inFlight) return false;
      if (normalized === lastKey && now - lastAt < windowMs) return false;
      inFlight = true;
      lastKey = normalized;
      lastAt = now;
      return true;
    },
    release() {
      inFlight = false;
    },
    get inFlight() {
      return inFlight;
    },
  };
}
