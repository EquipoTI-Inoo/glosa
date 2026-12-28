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
import { normalizeMatter } from "@/lib/cases/display";
import { seedCaseItems } from "@/lib/data/case-items";
import { clients as seedClients } from "@/lib/data/clients";
import { matters as seedCases } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import type {
  AttachmentMeta,
  CaseItem,
  ChatMessage,
  Citation,
  Client,
  Conversation,
  Matter,
} from "@/lib/types";

const STORAGE_KEY = "lexia.workspace.v2";

type Theme = "light" | "dark";

type Persisted = {
  conversations: Conversation[];
  cases: Matter[];
  clients: Client[];
  caseItems: CaseItem[];
  activeMatterId: string;
  activeConversationId: string;
  theme: Theme;
};

type Ephemeral = {
  source: Citation | null;
  sidebarOpen: boolean;
  collapsed: boolean;
  commandOpen: boolean;
  pendingPrompt: string | null;
  alexiaOpen: boolean;
  askBarHidden: boolean;
};

type Snapshot = Persisted & Ephemeral;

const serverSnapshot: Snapshot = {
  conversations: seedConversations,
  cases: seedCases,
  clients: seedClients,
  caseItems: seedCaseItems,
  activeMatterId: seedCases[0].id,
  activeConversationId: seedConversations[0].id,
  theme: "light",
  source: null,
  sidebarOpen: false,
  collapsed: false,
  commandOpen: false,
  pendingPrompt: null,
  alexiaOpen: false,
  askBarHidden: false,
};

let snapshot: Snapshot = serverSnapshot;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist(next: Snapshot) {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      conversations: next.conversations,
      cases: next.cases,
      clients: next.clients,
      caseItems: next.caseItems,
      activeMatterId: next.activeMatterId,
      activeConversationId: next.activeConversationId,
    }),
  );
  localStorage.setItem("glosa.theme", next.theme);
  document.documentElement.classList.toggle("dark", next.theme === "dark");
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  const storedTheme = localStorage.getItem("glosa.theme");
  const theme: Theme = storedTheme === "dark" || storedTheme === "light" ? storedTheme : "light";
  let conversations = seedConversations;
  let cases = seedCases;
  let clients = seedClients;
  let caseItems = seedCaseItems;
  let activeMatterId = seedCases[0].id;
  let activeConversationId = seedConversations[0].id;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      if (parsed.conversations?.length) conversations = parsed.conversations;
      if (parsed.cases?.length) cases = parsed.cases.map((item) => normalizeMatter(item));
      if (parsed.clients?.length) clients = parsed.clients;
      if (parsed.caseItems?.length) caseItems = parsed.caseItems;
      if (parsed.activeMatterId) activeMatterId = parsed.activeMatterId;
      if (parsed.activeConversationId) activeConversationId = parsed.activeConversationId;
    } catch {
      /* keep seed */
    }
  }
  snapshot = {
    ...snapshot,
    conversations,
    cases,
    clients,
    caseItems,
    activeMatterId,
    activeConversationId,
    theme,
  };
  document.documentElement.classList.toggle("dark", theme === "dark");
  snapshot = {
    ...snapshot,
    askBarHidden: localStorage.getItem("lexia.askbar.hidden") === "1",
  };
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

function update(partial: Partial<Snapshot>) {
  hydrate();
  snapshot = { ...snapshot, ...partial };
  persist(snapshot);
  emit();
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

async function syncFromServer() {
  try {
    const [clientsRes, casesRes] = await Promise.all([
      fetch("/api/clients", { credentials: "include" }),
      fetch("/api/cases", { credentials: "include" }),
    ]);
    if (!clientsRes.ok || !casesRes.ok) return;
    const clientsData = (await clientsRes.json()) as { clients?: Client[] };
    const casesData = (await casesRes.json()) as { cases?: Matter[] };
    const current = getSnapshot();
    update({
      clients: clientsData.clients?.length ? clientsData.clients : current.clients,
      cases: casesData.cases?.length ? casesData.cases.map((item) => normalizeMatter(item)) : current.cases,
    });
  } catch {
    /* fallback local */
  }
}

export type SaveResult = { ok: boolean; error?: string };

async function persistRemote<T>(url: string, method: "POST" | "PATCH", body: unknown) {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!response.ok) {
      const error = data?.error || `No se pudo guardar en el servidor (error ${response.status}).`;
      console.warn(`[LexIA] ${error}`);
      return { ok: false, error, data: null };
    }
    return { ok: true, data };
  } catch {
    const error = "No hay conexión con el servidor; el cambio quedó solo en este navegador.";
    console.warn(`[LexIA] ${error}`);
    return { ok: false, error, data: null };
  }
}

type WorkspaceContextValue = Snapshot & {
  matters: Matter[];
  cases: Matter[];
  clients: Client[];
  caseItems: CaseItem[];
  saveCase: (matter: Matter) => Promise<SaveResult>;
  saveClient: (client: Client) => Promise<SaveResult>;
  saveCaseItem: (item: CaseItem) => void;
  moveCaseItem: (itemId: string, caseId: string) => void;
  setActiveMatterId: (id: string) => void;
  setActiveConversationId: (id: string) => void;
  setSource: (citation: Citation | null) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setPendingPrompt: (prompt: string | null) => void;
  setAlexiaOpen: (open: boolean) => void;
  setAskBarHidden: (hidden: boolean) => void;
  activeMatter: Matter;
  /** Expediente elegido explícitamente como contexto. null = «Sin expediente». */
  contextMatter: Matter | null;
  clearActiveMatter: () => void;
  activeConversation: Conversation;
  createConversation: (title?: string) => string;
  updateConversation: (id: string, updater: (conversation: Conversation) => Conversation) => void;
  appendMessage: (conversationId: string, message: ChatMessage) => void;
  replaceMessage: (conversationId: string, messageId: string, message: ChatMessage) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    void syncFromServer();
  }, []);

  // Si el id guardado ya no existe (p. ej. tras sincronizar con el servidor) no se sustituye
  // en silencio por otro caso: el contexto queda en «Sin expediente».
  const contextMatter = state.activeMatterId
    ? (state.cases.find((matter) => matter.id === state.activeMatterId) ?? null)
    : null;
  const activeMatter = contextMatter ?? state.cases[0] ?? seedCases[0];
  const activeConversation =
    state.conversations.find((conversation) => conversation.id === state.activeConversationId) ??
    state.conversations[0];

  const setActiveMatterId = useCallback((id: string) => {
    const current = getSnapshot();
    const existing = current.conversations.find((conversation) => conversation.matterId === id);
    if (existing) {
      update({ activeMatterId: id, activeConversationId: existing.id });
      return;
    }
    const conversation: Conversation = {
      id: uid("conv"),
      matterId: id,
      title: "Nueva conversación",
      updatedAt: new Date().toISOString(),
      status: "en curso",
      messages: [],
    };
    update({
      activeMatterId: id,
      activeConversationId: conversation.id,
      conversations: [conversation, ...current.conversations],
    });
  }, []);

  const createConversation = useCallback((title = "Nueva conversación") => {
    const current = getSnapshot();
    const conversation: Conversation = {
      id: uid("conv"),
      matterId: current.activeMatterId,
      title,
      updatedAt: new Date().toISOString(),
      status: "en curso",
      messages: [],
    };
    update({
      conversations: [conversation, ...current.conversations],
      activeConversationId: conversation.id,
    });
    return conversation.id;
  }, []);

  const updateConversation = useCallback(
    (id: string, updater: (conversation: Conversation) => Conversation) => {
      const current = getSnapshot();
      update({
        conversations: current.conversations.map((conversation) =>
          conversation.id === id ? updater(conversation) : conversation,
        ),
      });
    },
    [],
  );

  const appendMessage = useCallback(
    (conversationId: string, message: ChatMessage) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        updatedAt: message.createdAt,
        messages: [...conversation.messages, message],
      }));
    },
    [updateConversation],
  );

  const replaceMessage = useCallback(
    (conversationId: string, messageId: string, message: ChatMessage) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.map((item) => (item.id === messageId ? message : item)),
      }));
    },
    [updateConversation],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      ...state,
      matters: state.cases,
      cases: state.cases,
      clients: state.clients,
      caseItems: state.caseItems,
      saveCase: async (matter) => {
        const current = getSnapshot();
        const next = normalizeMatter(matter);
        const exists = current.cases.some((item) => item.id === next.id);
        update({
          cases: exists ? current.cases.map((item) => (item.id === next.id ? next : item)) : [next, ...current.cases],
        });
        const result = await persistRemote<{ case?: Matter }>(exists ? `/api/cases/${next.id}` : "/api/cases", exists ? "PATCH" : "POST", next);
        const saved = result.data?.case;
        if (result.ok && saved) {
          // El servidor asigna el id definitivo: se reemplaza el provisional local.
          const after = getSnapshot();
          update({
            cases: after.cases.map((item) => (item.id === next.id ? normalizeMatter(saved) : item)),
            activeMatterId: after.activeMatterId === next.id ? saved.id : after.activeMatterId,
            conversations: after.conversations.map((conversation) =>
              conversation.matterId === next.id ? { ...conversation, matterId: saved.id } : conversation,
            ),
          });
        }
        return { ok: result.ok, error: result.error };
      },
      saveClient: async (client) => {
        const current = getSnapshot();
        const exists = current.clients.some((item) => item.id === client.id);
        update({
          clients: exists
            ? current.clients.map((item) => (item.id === client.id ? client : item))
            : [client, ...current.clients],
        });
        const result = await persistRemote<{ client?: Client }>(
          exists ? `/api/clients/${client.id}` : "/api/clients",
          exists ? "PATCH" : "POST",
          client,
        );
        const saved = result.data?.client;
        if (result.ok && saved) {
          const after = getSnapshot();
          update({
            clients: after.clients.map((item) => (item.id === client.id ? saved : item)),
            cases: after.cases.map((item) =>
              item.clientId === client.id ? { ...item, clientId: saved.id, client: saved.name } : item,
            ),
          });
        }
        return { ok: result.ok, error: result.error };
      },
      saveCaseItem: (item) => {
        const current = getSnapshot();
        const exists = current.caseItems.some((entry) => entry.id === item.id);
        update({
          caseItems: exists
            ? current.caseItems.map((entry) => (entry.id === item.id ? item : entry))
            : [item, ...current.caseItems],
        });
      },
      moveCaseItem: (itemId, caseId) => {
        const current = getSnapshot();
        update({
          caseItems: current.caseItems.map((entry) => (entry.id === itemId ? { ...entry, caseId } : entry)),
        });
      },
      setActiveMatterId,
      clearActiveMatter: () => update({ activeMatterId: "" }),
      contextMatter,
      setActiveConversationId: (id) => update({ activeConversationId: id }),
      setSource: (citation) => update({ source: citation }),
      setTheme: (theme) => update({ theme }),
      toggleTheme: () => update({ theme: getSnapshot().theme === "dark" ? "light" : "dark" }),
      setSidebarOpen: (open) => update({ sidebarOpen: open }),
      setCollapsed: (collapsed) => update({ collapsed }),
      setCommandOpen: (open) => update({ commandOpen: open }),
      setPendingPrompt: (prompt) => update({ pendingPrompt: prompt }),
      setAlexiaOpen: (open) => update({ alexiaOpen: open }),
      setAskBarHidden: (hidden) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("lexia.askbar.hidden", hidden ? "1" : "0");
        }
        update({ askBarHidden: hidden, alexiaOpen: hidden ? false : getSnapshot().alexiaOpen });
      },
      activeMatter,
      activeConversation,
      createConversation,
      updateConversation,
      appendMessage,
      replaceMessage,
    }),
    [
      state,
      activeMatter,
      contextMatter,
      activeConversation,
      setActiveMatterId,
      createConversation,
      updateConversation,
      appendMessage,
      replaceMessage,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace debe usarse dentro de WorkspaceProvider");
  return context;
}

export function newId(prefix: string) {
  return uid(prefix);
}

export type { AttachmentMeta };
