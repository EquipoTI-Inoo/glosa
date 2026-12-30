"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createSyncTracker } from "@/lib/store/sync-status";
import { onAuthReset, useAuth } from "@/lib/auth/AuthProvider";
import { readSession } from "@/lib/auth/session";
import type { CaseDeadlineRecord } from "@/lib/db/types";
import type { AgendaEvent } from "@/lib/modules/agenda";
import type {
  Contradiction,
  Deadline,
  DeadlineKind,
  Milestone,
  PlaybookRule,
  TimeEntry,
} from "@/lib/modules/types";

const STORAGE_PREFIX = "lexia.ops.v2";

type OpsState = {
  deadlines: Deadline[];
  milestones: Milestone[];
  contradictions: Contradiction[];
  rules: PlaybookRule[];
  entries: TimeEntry[];
  customEvents: AgendaEvent[];
};

const emptyOps: OpsState = {
  deadlines: [],
  milestones: [],
  contradictions: [],
  rules: [],
  entries: [],
  customEvents: [],
};

let snapshot: OpsState = emptyOps;
let hydratedScope: string | null = null;
const listeners = new Set<() => void>();

function currentScopeKey(): string {
  const session = readSession();
  return session ? `${STORAGE_PREFIX}:${session.firmId}:${session.id}` : `${STORAGE_PREFIX}:anon`;
}

export const opsSync = createSyncTracker();

function emit() {
  listeners.forEach((listener) => listener());
}

export function resetOpsCache() {
  hydratedScope = null;
  opsSync.set("loading");
  snapshot = emptyOps;
  emit();
}

onAuthReset(resetOpsCache);

function hydrate() {
  if (typeof window === "undefined") return;
  const scopeKey = currentScopeKey();
  if (hydratedScope === scopeKey) return;
  hydratedScope = scopeKey;

  const raw = localStorage.getItem(scopeKey);
  if (!raw) {
    snapshot = emptyOps;
    return;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<OpsState>;
    snapshot = {
      deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      contradictions: Array.isArray(parsed.contradictions) ? parsed.contradictions : [],
      rules: Array.isArray(parsed.rules) ? parsed.rules : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      customEvents: Array.isArray(parsed.customEvents) ? parsed.customEvents : [],
    };
  } catch {
    snapshot = emptyOps;
  }
}

function subscribe(listener: () => void) {
  hydrate();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  hydrate();
  return snapshot;
}

function getServerSnapshot() {
  return emptyOps;
}

function update(partial: Partial<OpsState>) {
  hydrate();
  snapshot = { ...snapshot, ...partial };
  try {
    localStorage.setItem(currentScopeKey(), JSON.stringify(snapshot));
  } catch {
    /* cuota de almacenamiento agotada */
  }
  emit();
}

function toUiDeadline(record: CaseDeadlineRecord): Deadline {
  const kind: DeadlineKind = record.kind === "contractual" ? "contractual" : "procesal";
  return {
    id: record.id,
    matterId: record.caseId,
    title: record.title,
    dueDate: record.dueDate,
    kind,
    materia: record.materia,
    source: record.source,
    done: record.done,
  };
}

export async function syncDeadlinesFromServer() {
  try {
    const response = await fetch("/api/deadlines", { credentials: "include" });
    if (!response.ok) {
      if (opsSync.get() !== "ready") opsSync.set("error");
      return;
    }
    const data = (await response.json()) as { deadlines?: CaseDeadlineRecord[] };
    if (Array.isArray(data.deadlines)) {
      update({ deadlines: data.deadlines.map(toUiDeadline) });
    }
    opsSync.set("ready");
  } catch {
    /* sin conexión */
    if (opsSync.get() !== "ready") opsSync.set("error");
  }
}

type OpsActionResult = { ok: boolean; error?: string };

type OpsContextValue = OpsState & {
  setDeadlines: (deadlines: Deadline[]) => void;
  createDeadline: (input: Omit<Deadline, "id" | "done"> & { done?: boolean }) => Promise<OpsActionResult>;
  toggleDeadline: (id: string, done?: boolean) => Promise<OpsActionResult>;
  removeDeadline: (id: string) => Promise<OpsActionResult>;
  refreshDeadlines: () => Promise<void>;
  setMilestones: (milestones: Milestone[]) => void;
  setRules: (rules: PlaybookRule[]) => void;
  setEntries: (entries: TimeEntry[]) => void;
  setCustomEvents: (events: AgendaEvent[]) => void;
};

const OpsContext = createContext<OpsContextValue | null>(null);

export function OpsProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!session) return;
    hydrate();
    emit();
    void syncDeadlinesFromServer();
  }, [session?.id, session?.firmId, session]);

  const setDeadlines = useCallback((deadlines: Deadline[]) => update({ deadlines }), []);
  const setMilestones = useCallback((milestones: Milestone[]) => update({ milestones }), []);
  const setRules = useCallback((rules: PlaybookRule[]) => update({ rules }), []);
  const setEntries = useCallback((entries: TimeEntry[]) => update({ entries }), []);
  const setCustomEvents = useCallback((customEvents: AgendaEvent[]) => update({ customEvents }), []);

  const createDeadline = useCallback(
    async (input: Omit<Deadline, "id" | "done"> & { done?: boolean }): Promise<OpsActionResult> => {
      try {
        const response = await fetch("/api/deadlines", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caseId: input.matterId,
            title: input.title,
            dueDate: input.dueDate,
            kind: input.kind,
            materia: input.materia,
            source: input.source,
            done: input.done ?? false,
          }),
        });
        const data = (await response.json().catch(() => ({}))) as { deadline?: CaseDeadlineRecord; error?: string };
        if (!response.ok || !data.deadline) {
          return { ok: false, error: data.error || "No se pudo guardar el plazo en el servidor." };
        }
        const created = toUiDeadline(data.deadline);
        update({ deadlines: [created, ...getSnapshot().deadlines.filter((item) => item.id !== created.id)] });
        return { ok: true };
      } catch {
        return { ok: false, error: "No hay conexión con el servidor." };
      }
    },
    [],
  );

  const toggleDeadline = useCallback(async (id: string, done = true): Promise<OpsActionResult> => {
    const previous = getSnapshot().deadlines;
    update({ deadlines: previous.map((entry) => (entry.id === id ? { ...entry, done } : entry)) });
    try {
      const response = await fetch(`/api/deadlines/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done }),
      });
      const data = (await response.json().catch(() => ({}))) as { deadline?: CaseDeadlineRecord; error?: string };
      if (!response.ok || !data.deadline) {
        update({ deadlines: previous });
        return { ok: false, error: data.error || "No se pudo actualizar el plazo." };
      }
      const saved = toUiDeadline(data.deadline);
      update({ deadlines: getSnapshot().deadlines.map((entry) => (entry.id === id ? saved : entry)) });
      return { ok: true };
    } catch {
      update({ deadlines: previous });
      return { ok: false, error: "No hay conexión con el servidor." };
    }
  }, []);

  const removeDeadline = useCallback(async (id: string): Promise<OpsActionResult> => {
    const previous = getSnapshot().deadlines;
    update({ deadlines: previous.filter((entry) => entry.id !== id) });
    try {
      const response = await fetch(`/api/deadlines/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        update({ deadlines: previous });
        return { ok: false, error: data.error || "No se pudo eliminar el plazo." };
      }
      return { ok: true };
    } catch {
      update({ deadlines: previous });
      return { ok: false, error: "No hay conexión con el servidor." };
    }
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setDeadlines,
      createDeadline,
      toggleDeadline,
      removeDeadline,
      refreshDeadlines: syncDeadlinesFromServer,
      setMilestones,
      setRules,
      setEntries,
      setCustomEvents,
    }),
    [state, setDeadlines, createDeadline, toggleDeadline, removeDeadline, setMilestones, setRules, setEntries, setCustomEvents],
  );
  return <OpsContext.Provider value={value}>{children}</OpsContext.Provider>;
}

export function useOps() {
  const context = useContext(OpsContext);
  if (!context) throw new Error("useOps debe usarse dentro de OpsProvider");
  return context;
}
