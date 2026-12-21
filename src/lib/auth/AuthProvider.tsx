"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  clearSession,
  readSession,
  writeSession,
  type Session,
} from "@/lib/auth/session";

type AuthSnapshot = { ready: boolean; session: Session | null };

const serverSnapshot: AuthSnapshot = { ready: false, session: null };
let snapshot: AuthSnapshot = serverSnapshot;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  snapshot = { ready: true, session: readSession() };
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
  return serverSnapshot;
}

type AuthContextValue = AuthSnapshot & {
  login: (session: Session) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const login = useCallback((session: Session) => {
    writeSession(session);
    snapshot = { ready: true, session };
    emit();
  }, []);

  const logout = useCallback(() => {
    clearSession();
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
