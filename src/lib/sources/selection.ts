"use client";

import { useSyncExternalStore } from "react";
import { MOST_SEARCHED, legalSources } from "@/lib/sources/catalog";

const STORAGE_KEY = "glosa.sources.v1";

export type SourceSelection = {
  all: boolean;
  names: string[];
};

const defaultSelection: SourceSelection = { all: true, names: [] };

let selection: SourceSelection = defaultSelection;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function readStored(): SourceSelection {
  if (typeof window === "undefined") return defaultSelection;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultSelection;
  try {
    const parsed = JSON.parse(raw) as Partial<SourceSelection>;
    const names = Array.isArray(parsed.names)
      ? parsed.names.filter((name) => legalSources.some((source) => source.name === name))
      : [];
    if (parsed.all) return { all: true, names: [] };
    return { all: false, names };
  } catch {
    return defaultSelection;
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  selection = readStored();
  hydrated = true;
}

export function getSourceSelection() {
  hydrate();
  return selection;
}

export function setSourceSelection(next: SourceSelection) {
  selection = next.all ? { all: true, names: [] } : { all: false, names: [...new Set(next.names)] };
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  }
  emit();
}

export function toggleSourceName(name: string) {
  const current = getSourceSelection();
  if (current.all) {
    setSourceSelection({
      all: false,
      names: legalSources.map((source) => source.name).filter((item) => item !== name),
    });
    return;
  }
  const names = current.names.includes(name)
    ? current.names.filter((item) => item !== name)
    : [...current.names, name];
  setSourceSelection(names.length === legalSources.length ? { all: true, names: [] } : { all: false, names });
}

export function selectMostSearched() {
  setSourceSelection({ all: false, names: MOST_SEARCHED.map((item) => item.name) });
}

export function selectedSourceNames(current = getSourceSelection()) {
  return current.all ? null : current.names;
}

export function isSourceSelected(name: string, current = getSourceSelection()) {
  return current.all || current.names.includes(name);
}

export function useSourceSelection() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSourceSelection,
    () => defaultSelection,
  );
}
