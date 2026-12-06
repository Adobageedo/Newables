"use client";

import {
  useAui,
  type MessageStorageEntry,
  type RemoteThreadListAdapter,
  type ThreadHistoryAdapter,
} from "@assistant-ui/react";
import { createAssistantStream } from "assistant-stream";
import { useMemo } from "react";

type ThreadJson = {
  id: string;
  title: string | null;
  status: "regular" | "archived";
  updatedAt: string;
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!res.ok)
    throw new Error(`${init?.method ?? "GET"} ${path}: ${res.status}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const toMetadata = (t: ThreadJson) => ({
  remoteId: t.id,
  status: t.status,
  title: t.title ?? undefined,
  lastMessageAt: new Date(t.updatedAt),
});

/**
 * Message history of the active thread. Read-only on purpose: messages are
 * written by /api/chat on the server (JOURNAL D14), so `append` does nothing.
 */
function useHistoryAdapter(): ThreadHistoryAdapter {
  const aui = useAui();
  return useMemo<ThreadHistoryAdapter>(
    () => ({
      // Required by the type, unused by useChatRuntime (it goes through withFormat).
      load: async () => ({ messages: [] }),
      append: async () => {},
      withFormat: (fmt) => ({
        async load() {
          const { remoteId } = aui.threadListItem.getState();
          if (!remoteId) return { messages: [] };
          const rows = await api<MessageStorageEntry<never>[]>(
            `/api/threads/${remoteId}/messages`,
          );
          return { messages: rows.map((row) => fmt.decode(row)) };
        },
        append: async () => {},
      }),
    }),
    [aui],
  );
}

function useAdapters() {
  const history = useHistoryAdapter();
  return useMemo(() => ({ history }), [history]);
}

export const threadListAdapter: RemoteThreadListAdapter = {
  async list() {
    const threads = await api<ThreadJson[]>("/api/threads");
    return { threads: threads.map(toMetadata) };
  },
  async initialize() {
    const { id } = await api<{ id: string }>("/api/threads", {
      method: "POST",
    });
    return { remoteId: id };
  },
  async fetch(remoteId) {
    return toMetadata(await api<ThreadJson>(`/api/threads/${remoteId}`));
  },
  async rename(remoteId, title) {
    await api(`/api/threads/${remoteId}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
  },
  async archive(remoteId) {
    await api(`/api/threads/${remoteId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "archived" }),
    });
  },
  async unarchive(remoteId) {
    await api(`/api/threads/${remoteId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "regular" }),
    });
  },
  async delete(remoteId) {
    await api(`/api/threads/${remoteId}`, { method: "DELETE" });
  },
  // The server generates the title from the stored first message and saves
  // it before answering, as the adapter contract requires (the runtime only
  // displays the streamed title). An empty stream leaves the thread untitled:
  // the runtime tries again once the run ends.
  async generateTitle(remoteId) {
    const { title } = await api<{ title: string | null }>(
      `/api/threads/${remoteId}/title`,
      { method: "POST" },
    );
    return createAssistantStream((controller) => {
      if (title) controller.appendText(title);
    });
  },
  unstable_useAdapters: useAdapters,
};
