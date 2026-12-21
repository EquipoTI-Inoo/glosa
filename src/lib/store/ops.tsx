"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { seedContradictions, seedMilestones } from "@/lib/data/chronology";
import { seedDeadlines } from "@/lib/data/deadlines";
import { seedPlaybook } from "@/lib/data/playbook";
import { seedTimeEntries } from "@/lib/data/timesheet";
import type {
  Contradiction,
  Deadline,
  Milestone,
  PlaybookRule,
  TimeEntry,
} from "@/lib/modules/types";

const KEY = "glosa.ops.v1";

type OpsState = {
  deadlines: Deadline[];
  milestones: Milestone[];
  contradictions: Contradiction[];
  rules: PlaybookRule[];
  entries: TimeEntry[];
};

const seed: OpsState = {
  deadlines: seedDeadlines,
  milestones: seedMilestones,
  contradictions: seedContradictions,
  rules: seedPlaybook,
  entries: seedTimeEntries,
};

let snapshot: OpsState = seed;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as Partial<OpsState>;
    snapshot = {
      deadlines: parsed.deadlines?.length ? parsed.deadlines : seed.deadlines,
      milestones: parsed.milestones?.length ? parsed.milestones : seed.milestones,
      contradictions: parsed.contradictions?.length ? parsed.contradictions : seed.contradictions,
      rules: parsed.rules?.length ? parsed.rules : seed.rules,
      entries: parsed.entries?.length ? parsed.entries : seed.entries,
    };
  } catch {
    snapshot = seed;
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
  return seed;
}

function update(partial: Partial<OpsState>) {
  hydrate();
  snapshot = { ...snapshot, ...partial };
  localStorage.setItem(KEY, JSON.stringify(snapshot));
  emit();
}

type OpsContextValue = OpsState & {
  setDeadlines: (deadlines: Deadline[]) => void;
  setMilestones: (milestones: Milestone[]) => void;
  setRules: (rules: PlaybookRule[]) => void;
  setEntries: (entries: TimeEntry[]) => void;
};

const OpsContext = createContext<OpsContextValue | null>(null);

export function OpsProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setDeadlines = useCallback((deadlines: Deadline[]) => update({ deadlines }), []);
  const setMilestones = useCallback((milestones: Milestone[]) => update({ milestones }), []);
  const setRules = useCallback((rules: PlaybookRule[]) => update({ rules }), []);
  const setEntries = useCallback((entries: TimeEntry[]) => update({ entries }), []);
  const value = useMemo(
    () => ({ ...state, setDeadlines, setMilestones, setRules, setEntries }),
    [state, setDeadlines, setMilestones, setRules, setEntries],
  );
  return <OpsContext.Provider value={value}>{children}</OpsContext.Provider>;
}

export function useOps() {
  const context = useContext(OpsContext);
  if (!context) throw new Error("useOps debe usarse dentro de OpsProvider");
  return context;
}
