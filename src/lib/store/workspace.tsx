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
import { ALEXIA_LAYOUT_KEY, DEFAULT_ALEXIA_LAYOUT, parseAlexiaLayout, type AlexiaLayout } from "@/lib/alexia/layout";
import { readSession } from "@/lib/auth/session";
import { normalizeMatter } from "@/lib/cases/display";
import type {
  AttachmentMeta,
  CaseItem,
  ChatMessage,
  Citation,
  Client,
  Conversation,
  Matter,
} from "@/lib/types";

const STORAGE_PREFIX = "lexia.workspace.v3";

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
  alexiaLayout: AlexiaLayout;
  /** Alexia está preparando una respuesta (aunque el panel esté cerrado). */
  alexiaBusy: boolean;
};

type Snapshot = Persisted & Ephemeral;

const EMPTY_MATTER: Matter = {
  id: "",
  code: "",
  title: "Sin expediente",
  tag: "Sin expediente",
  clientId: "",
  client: "",
  counterparty: "",
  representedParty: "Asesorado",
  area: "",
  forum: "",
  status: "activo",
  lawyer: "",
  description: "",
  notes: "",
  updatedAt: "",
};

function defaultConversation(): Conversation {
  return {
    id: "conv-inicial",
    matterId: "",
    title: "Nueva conversación",
    updatedAt: "2026-01-01T00:00:00.000Z",
    status: "en curso",
    messages: [],
  };
}

const serverSnapshot: Snapshot = {
  conversations: [defaultConversation()],
  cases: [],
  clients: [],
  caseItems: [],
  activeMatterId: "",
  activeConversationId: "conv-inicial",
  theme: "light",
  source: null,
  sidebarOpen: false,
  collapsed: false,
  commandOpen: false,
  pendingPrompt: null,
  alexiaOpen: false,
  alexiaLayout: DEFAULT_ALEXIA_LAYOUT,
  alexiaBusy: false,
};

let snapshot: Snapshot = serverSnapshot;
let hydratedScope: string | null = null;
const listeners = new Set<() => void>();

function currentScopeKey(): string {
  const session = readSession();
  return session ? `${STORAGE_PREFIX}:${session.firmId}:${session.id}` : `${STORAGE_PREFIX}:anon`;
}

export const workspaceSync = createSyncTracker();

function emit() {
  listeners.forEach((listener) => listener());
}

export function resetWorkspaceCache() {
  hydratedScope = null;
  workspaceSync.set("loading");
  snapshot = { ...serverSnapshot, conversations: [defaultConversation()] };
  emit();
}

onAuthReset(resetWorkspaceCache);

function persist(next: Snapshot) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      currentScopeKey(),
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
  } catch {
    /* cuota de almacenamiento agotada */
  }
  document.documentElement.classList.toggle("dark", next.theme === "dark");
}

function hydrate() {
  if (typeof window === "undefined") return;
  const scopeKey = currentScopeKey();
  if (hydratedScope === scopeKey) return;
  hydratedScope = scopeKey;

  const storedTheme = localStorage.getItem("glosa.theme");
  const theme: Theme = storedTheme === "dark" || storedTheme === "light" ? storedTheme : "light";
  let conversations: Conversation[] = [
    {
      id: uid("conv"),
      matterId: "",
      title: "Nueva conversación",
      updatedAt: new Date().toISOString(),
      status: "en curso",
      messages: [],
    },
  ];
  let cases: Matter[] = [];
  let clients: Client[] = [];
  let caseItems: CaseItem[] = [];
  let activeMatterId = "";
  let activeConversationId = conversations[0].id;

  const raw = localStorage.getItem(scopeKey);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      if (Array.isArray(parsed.conversations) && parsed.conversations.length) {
        conversations = parsed.conversations;
      }
      if (Array.isArray(parsed.cases)) cases = parsed.cases.map((item) => normalizeMatter(item));
      if (Array.isArray(parsed.clients)) clients = parsed.clients;
      if (Array.isArray(parsed.caseItems)) caseItems = parsed.caseItems;
      if (typeof parsed.activeMatterId === "string") activeMatterId = parsed.activeMatterId;
      if (parsed.activeConversationId) activeConversationId = parsed.activeConversationId;
    } catch {
      /* estado vacío */
    }
  }

  document.documentElement.classList.toggle("dark", theme === "dark");
  snapshot = {
    ...serverSnapshot,
    conversations,
    cases,
    clients,
    caseItems,
    activeMatterId,
    activeConversationId,
    theme,
    alexiaLayout: parseAlexiaLayout(localStorage.getItem(ALEXIA_LAYOUT_KEY)),
    alexiaOpen: localStorage.getItem("lexia.alexia.open") === "1",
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
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function syncFromServer() {
  try {
    const [clientsRes, casesRes, chatRes] = await Promise.all([
      fetch("/api/clients", { credentials: "include" }),
      fetch("/api/cases", { credentials: "include" }),
      fetch("/api/chat", { credentials: "include" }),
    ]);
    if (!clientsRes.ok || !casesRes.ok) {
      workspaceSync.set("error");
      return;
    }
    const clientsData = (await clientsRes.json()) as { clients?: Client[] };
    const casesData = (await casesRes.json()) as { cases?: Matter[] };
    const chatData = chatRes.ok ? ((await chatRes.json()) as { conversations?: Conversation[] }) : {};

    const current = getSnapshot();
    const serverClients = Array.isArray(clientsData.clients) ? clientsData.clients : current.clients;
    const serverCases = Array.isArray(casesData.cases)
      ? casesData.cases.map((item) => normalizeMatter(item))
      : current.cases;

    let nextConversations = current.conversations;
    if (Array.isArray(chatData.conversations) && chatData.conversations.length > 0) {
      const serverIds = new Set(chatData.conversations.map((item) => item.id));
      const localEmpty = current.conversations.filter(
        (item) => item.messages.length === 0 && !serverIds.has(item.id),
      );
      nextConversations = [...chatData.conversations, ...localEmpty];
    }

    const validActiveMatter =
      current.activeMatterId && serverCases.some((item) => item.id === current.activeMatterId)
        ? current.activeMatterId
        : (serverCases[0]?.id ?? "");

    const validActiveConv = nextConversations.some((item) => item.id === current.activeConversationId)
      ? current.activeConversationId
      : (nextConversations[0]?.id ?? "");

    update({
      clients: serverClients,
      cases: serverCases,
      conversations: nextConversations,
      activeMatterId: validActiveMatter,
      activeConversationId: validActiveConv,
    });
    workspaceSync.set("ready");
  } catch {
    workspaceSync.set("error");
    /* fallback caché del usuario actual */
  }
}

export type SaveResult<T = undefined> = { ok: boolean; error?: string; saved?: T };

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
    const error = "No hay conexión con el servidor.";
    console.warn(`[LexIA] ${error}`);
    return { ok: false, error, data: null };
  }
}

type WorkspaceContextValue = Snapshot & {
  matters: Matter[];
  cases: Matter[];
  clients: Client[];
  caseItems: CaseItem[];
  saveCase: (matter: Matter) => Promise<SaveResult<Matter>>;
  saveClient: (client: Client) => Promise<SaveResult<Client>>;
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
  setAlexiaLayout: (layout: AlexiaLayout) => void;
  setAlexiaBusy: (busy: boolean) => void;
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
  const { session } = useAuth();
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!session) return;
    hydrate();
    emit();
    void syncFromServer();
  }, [session?.id, session?.firmId, session]);

  const contextMatter = state.activeMatterId
    ? (state.cases.find((matter) => matter.id === state.activeMatterId) ?? null)
    : null;
  const activeMatter = contextMatter ?? state.cases[0] ?? EMPTY_MATTER;
  const activeConversation =
    state.conversations.find((conversation) => conversation.id === state.activeConversationId) ??
    state.conversations[0] ??
    defaultConversation();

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
        const previous = getSnapshot().cases;
        const next = normalizeMatter(matter);
        const exists = previous.some((item) => item.id === next.id);
        update({
          cases: exists ? previous.map((item) => (item.id === next.id ? next : item)) : [next, ...previous],
        });
        const result = await persistRemote<{ case?: Matter }>(
          exists ? `/api/cases/${encodeURIComponent(next.id)}` : "/api/cases",
          exists ? "PATCH" : "POST",
          next,
        );
        const saved = result.data?.case ? normalizeMatter(result.data.case) : undefined;
        if (result.ok && saved) {
          const after = getSnapshot();
          update({
            cases: after.cases.map((item) => (item.id === next.id ? saved : item)),
            activeMatterId: after.activeMatterId === next.id ? saved.id : after.activeMatterId,
            conversations: after.conversations.map((conversation) =>
              conversation.matterId === next.id ? { ...conversation, matterId: saved.id } : conversation,
            ),
          });
          return { ok: true, saved };
        }
        update({ cases: previous });
        return { ok: false, error: result.error };
      },
      saveClient: async (client) => {
        const previous = getSnapshot().clients;
        const exists = previous.some((item) => item.id === client.id);
        update({
          clients: exists
            ? previous.map((item) => (item.id === client.id ? client : item))
            : [client, ...previous],
        });
        const result = await persistRemote<{ client?: Client }>(
          exists ? `/api/clients/${encodeURIComponent(client.id)}` : "/api/clients",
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
          return { ok: true, saved };
        }
        update({ clients: previous });
        return { ok: false, error: result.error };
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
      setAlexiaOpen: (open) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("lexia.alexia.open", open ? "1" : "0");
        }
        update({ alexiaOpen: open });
      },
      setAlexiaBusy: (busy) => update({ alexiaBusy: busy }),
      setAlexiaLayout: (layout) => {
        if (typeof window !== "undefined") localStorage.setItem(ALEXIA_LAYOUT_KEY, layout);
        update({ alexiaLayout: layout });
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
