"use client";

import { useEffect, useSyncExternalStore } from "react";
import { onAuthReset } from "@/lib/auth/AuthProvider";
import { EMPTY_IDENTITY, type DocTemplateView, type FirmIdentity } from "@/lib/identidad/types";

/**
 * Identidad del estudio y plantillas en el navegador: una sola carga compartida
 * por la página de identidad, el editor y las listas. `reloadBranding()` tras
 * cada cambio.
 */

export type BrandingSnapshot = {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  identity: FirmIdentity;
  logoUrl: string | null;
  firmName: string;
  canEdit: boolean;
  templates: DocTemplateView[];
};

const initial: BrandingSnapshot = {
  status: "idle",
  error: null,
  identity: EMPTY_IDENTITY,
  logoUrl: null,
  firmName: "",
  canEdit: false,
  templates: [],
};

let snapshot: BrandingSnapshot = initial;
let pending: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<BrandingSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

onAuthReset(() => {
  pending = null;
  set(initial);
});

async function readJson<T>(response: Response): Promise<T & { error?: string }> {
  return (await response.json().catch(() => ({}))) as T & { error?: string };
}

export function reloadBranding(): Promise<void> {
  if (pending) return pending;
  if (snapshot.status !== "ready") set({ status: "loading", error: null });
  pending = (async () => {
    try {
      const [identityRes, templatesRes] = await Promise.all([
        fetch("/api/identidad", { credentials: "include", cache: "no-store" }),
        fetch("/api/plantillas", { credentials: "include", cache: "no-store" }),
      ]);
      const identityData = await readJson<{ identity?: FirmIdentity; logoUrl?: string | null; firmName?: string; canEdit?: boolean }>(identityRes);
      const templatesData = await readJson<{ templates?: DocTemplateView[] }>(templatesRes);
      if (!identityRes.ok || !templatesRes.ok) {
        set({ status: "error", error: identityData.error || templatesData.error || "No se pudo cargar la identidad del estudio." });
        return;
      }
      set({
        status: "ready",
        error: null,
        identity: identityData.identity ?? EMPTY_IDENTITY,
        logoUrl: identityData.logoUrl ?? null,
        firmName: identityData.firmName ?? "",
        canEdit: Boolean(identityData.canEdit),
        templates: Array.isArray(templatesData.templates) ? templatesData.templates : [],
      });
    } catch {
      set({ status: "error", error: "No hay conexión con el servidor." });
    } finally {
      pending = null;
    }
  })();
  return pending;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBranding() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => initial);
  useEffect(() => {
    if (snapshot.status === "idle") void reloadBranding();
  }, []);
  return state;
}

/** Envía un formulario o JSON y devuelve { ok, data } con el error del servidor en español. */
export async function sendBranding<T = Record<string, unknown>>(
  url: string,
  init: { method: string; json?: unknown; form?: FormData },
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  try {
    const response = await fetch(url, {
      method: init.method,
      credentials: "include",
      headers: init.json !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.form ?? (init.json !== undefined ? JSON.stringify(init.json) : undefined),
    });
    return { ok: response.ok, status: response.status, data: await readJson<T>(response) };
  } catch {
    return { ok: false, status: 0, data: { error: "No hay conexión con el servidor." } as T & { error?: string } };
  }
}

export function assetSrc(assetId: string | null | undefined) {
  return assetId ? `/api/identidad/archivos/${encodeURIComponent(assetId)}` : null;
}

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export type TemplatePreview = {
  format: DocTemplateView["format"];
  bodyHtml: string;
  headerHtml: string;
  footerHtml: string;
};

const previews = new Map<string, Promise<TemplatePreview>>();

/** Vista previa (HTML saneado en el servidor) de una plantilla. Se cachea por archivo. */
export function loadTemplatePreview(template: Pick<DocTemplateView, "id" | "assetId">): Promise<TemplatePreview> {
  const key = `${template.id}:${template.assetId}`;
  let found = previews.get(key);
  if (!found) {
    found = (async () => {
      const response = await fetch(`/api/plantillas/${encodeURIComponent(template.id)}/vista`, { credentials: "include" });
      const data = await readJson<TemplatePreview>(response);
      if (!response.ok) throw new Error(data.error || "No se pudo abrir la plantilla.");
      return data;
    })();
    previews.set(key, found);
    found.catch(() => previews.delete(key));
  }
  return found;
}
