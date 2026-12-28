"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { clearSession, writeSession, type Session } from "@/lib/auth/session";

type AuthSnapshot = { ready: boolean; session: Session | null };

const serverSnapshot: AuthSnapshot = { ready: false, session: null };
let snapshot: AuthSnapshot = serverSnapshot;
let hydrated = false;
const listeners = new Set<() => void>();
const logoutCleanupCallbacks = new Set<() => void>();

export function onAuthReset(callback: () => void) {
  logoutCleanupCallbacks.add(callback);
  return () => logoutCleanupCallbacks.delete(callback);
}

/** Purga en localStorage todas las cachés locales de sesión, workspace, ops, revisor y documentos. */
export function purgeUserBrowserStorage() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (
        key === "glosa.theme" ||
        key === "lexia.askbar.hidden"
      ) {
        continue;
      }
      if (key.startsWith("lexia.") || key.startsWith("glosa.")) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) localStorage.removeItem(key);
  } catch {
    /* almacenamiento local restringido */
  }
  logoutCleanupCallbacks.forEach((cb) => cb());
}

function emit() {
  listeners.forEach((listener) => listener());
}

async function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const response = await fetch("/api/auth/me", { credentials: "include" });
    if (!response.ok) {
      clearSession();
      purgeUserBrowserStorage();
      snapshot = { ready: true, session: null };
      emit();
      return;
    }
    const data = (await response.json()) as { session: Session | null };
    if (data.session) {
      writeSession(data.session);
    } else {
      clearSession();
      purgeUserBrowserStorage();
    }
    snapshot = { ready: true, session: data.session };
    emit();
  } catch {
    snapshot = { ready: true, session: null };
    emit();
  }
}

function subscribe(listener: () => void) {
  void hydrate();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  void hydrate();
  return snapshot;
}

function getServerSnapshot() {
  return serverSnapshot;
}

type AuthContextValue = AuthSnapshot & {
  login: (session: Session) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const login = useCallback((nextSession: Session) => {
    if (snapshot.session && snapshot.session.id !== nextSession.id) {
      purgeUserBrowserStorage();
    }
    writeSession(nextSession);
    snapshot = { ready: true, session: nextSession };
    emit();
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      /* la cookie HttpOnly se invalida en el servidor cuando hay conexión */
    }
    clearSession();
    purgeUserBrowserStorage();
    snapshot = { ready: true, session: null };
    emit();
  }, []);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}
