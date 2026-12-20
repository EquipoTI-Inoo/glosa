"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { matters } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import type {
  AttachmentMeta,
  ChatMessage,
  Citation,
  Conversation,
  Matter,
} from "@/lib/types";

const STORAGE_KEY = "lexia.workspace.v1";

type Theme = "light" | "dark";

type Persisted = {
  conversations: Conversation[];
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
};

type Snapshot = Persisted & Ephemeral;

const serverSnapshot: Snapshot = {
  conversations: seedConversations,
  activeMatterId: matters[0].id,
  activeConversationId: seedConversations[0].id,
  theme: "light",
  source: null,
  sidebarOpen: false,
  collapsed: false,
  commandOpen: false,
  pendingPrompt: null,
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
      activeMatterId: next.activeMatterId,
      activeConversationId: next.activeConversationId,
    }),
  );
  localStorage.setItem("lexia.theme", next.theme);
  document.documentElement.classList.toggle("dark", next.theme === "dark");
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  const storedTheme = localStorage.getItem("lexia.theme");
  const theme: Theme =
    storedTheme === "dark" || storedTheme === "light"
      ? storedTheme
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  let conversations = seedConversations;
  let activeMatterId = matters[0].id;
  let activeConversationId = seedConversations[0].id;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      if (parsed.conversations?.length) conversations = parsed.conversations;
      if (parsed.activeMatterId) activeMatterId = parsed.activeMatterId;
      if (parsed.activeConversationId) activeConversationId = parsed.activeConversationId;
    } catch {
      /* keep seed */
    }
  }
  snapshot = {
    ...snapshot,
    conversations,
    activeMatterId,
    activeConversationId,
    theme,
  };
  document.documentElement.classList.toggle("dark", theme === "dark");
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

type WorkspaceContextValue = Snapshot & {
  matters: Matter[];
  setActiveMatterId: (id: string) => void;
  setActiveConversationId: (id: string) => void;
  setSource: (citation: Citation | null) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setPendingPrompt: (prompt: string | null) => void;
  activeMatter: Matter;
  activeConversation: Conversation;
  createConversation: (title?: string) => string;
  updateConversation: (id: string, updater: (conversation: Conversation) => Conversation) => void;
  appendMessage: (conversationId: string, message: ChatMessage) => void;
  replaceMessage: (conversationId: string, messageId: string, message: ChatMessage) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const activeMatter = matters.find((matter) => matter.id === state.activeMatterId) ?? matters[0];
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
      matters,
      setActiveMatterId,
      setActiveConversationId: (id) => update({ activeConversationId: id }),
      setSource: (citation) => update({ source: citation }),
      setTheme: (theme) => update({ theme }),
      toggleTheme: () => update({ theme: getSnapshot().theme === "dark" ? "light" : "dark" }),
      setSidebarOpen: (open) => update({ sidebarOpen: open }),
      setCollapsed: (collapsed) => update({ collapsed }),
      setCommandOpen: (open) => update({ commandOpen: open }),
      setPendingPrompt: (prompt) => update({ pendingPrompt: prompt }),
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
