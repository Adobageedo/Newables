import "server-only";
import type { ChatRepo, MessageRow, ThreadRow } from "./types";

/**
 * In-memory store, used until Supabase is wired (PLAN step 6). Same interface
 * as the future Supabase repo, so the routes will not change. Data is lost on
 * server restart. Kept on globalThis so that dev hot reload does not wipe it.
 */
type Store = { threads: Map<string, ThreadRow>; messages: MessageRow[] };

const globalStore = globalThis as unknown as { __chatStore?: Store };
const store: Store = (globalStore.__chatStore ??= {
  threads: new Map(),
  messages: [],
});

const now = () => new Date().toISOString();

export const chatRepo: ChatRepo = {
  async listThreads() {
    return [...store.threads.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  },

  async createThread() {
    const thread: ThreadRow = {
      id: crypto.randomUUID(),
      title: null,
      status: "regular",
      createdAt: now(),
      updatedAt: now(),
    };
    store.threads.set(thread.id, thread);
    return thread;
  },

  async getThread(id) {
    return store.threads.get(id) ?? null;
  },

  async updateThread(id, patch) {
    const thread = store.threads.get(id);
    if (!thread) return null;
    const updated = { ...thread, ...patch, updatedAt: now() };
    store.threads.set(id, updated);
    return updated;
  },

  async deleteThread(id) {
    store.messages = store.messages.filter((m) => m.threadId !== id);
    return store.threads.delete(id);
  },

  async listMessages(threadId) {
    return store.messages.filter((m) => m.threadId === threadId);
  },

  async saveMessage(row) {
    const index = store.messages.findIndex(
      (m) => m.threadId === row.threadId && m.id === row.id,
    );
    if (index >= 0) {
      store.messages[index] = { ...store.messages[index], ...row };
    } else {
      store.messages.push({ ...row, createdAt: now() });
    }
    const thread = store.threads.get(row.threadId);
    if (thread) thread.updatedAt = now();
  },
};
