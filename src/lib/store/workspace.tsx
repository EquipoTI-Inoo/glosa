"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { seedCaseItems } from "@/lib/data/case-items";
import { matters as seedCases } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import type {
  AttachmentMeta,
  CaseItem,
  ChatMessage,
  Citation,
  Conversation,
  Matter,
} from "@/lib/types";

const STORAGE_KEY = "glosa.workspace.v1";

type Theme = "light" | "dark";

type Persisted = {
  conversations: Conversation[];
  cases: Matter[];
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
};

type Snapshot = Persisted & Ephemeral;

const serverSnapshot: Snapshot = {
  conversations: seedConversations,
  cases: seedCases,
  caseItems: seedCaseItems,
  activeMatterId: seedCases[0].id,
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
      cases: next.cases,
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
  const theme: Theme =
    storedTheme === "dark" || storedTheme === "light"
      ? storedTheme
      : "light";
  let conversations = seedConversations;
  let cases = seedCases;
  let caseItems = seedCaseItems;
  let activeMatterId = seedCases[0].id;
  let activeConversationId = seedConversations[0].id;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      if (parsed.conversations?.length) conversations = parsed.conversations;
      if (parsed.cases?.length) cases = parsed.cases;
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
    caseItems,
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
  cases: Matter[];
  caseItems: CaseItem[];
  saveCase: (matter: Matter) => void;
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

  const activeMatter = state.cases.find((matter) => matter.id === state.activeMatterId) ?? state.cases[0] ?? seedCases[0];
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
      caseItems: state.caseItems,
      saveCase: (matter) => {
        const current = getSnapshot();
        const exists = current.cases.some((item) => item.id === matter.id);
        update({
          cases: exists ? current.cases.map((item) => (item.id === matter.id ? matter : item)) : [matter, ...current.cases],
        });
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
