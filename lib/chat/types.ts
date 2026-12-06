// Shapes of the chat store, shared by the repo, the routes and the pure helpers.

export type ThreadStatus = "regular" | "archived";

export type ThreadRow = {
  id: string;
  title: string | null;
  status: ThreadStatus;
  createdAt: string;
  updatedAt: string;
};

/**
 * One stored message. `content` is the AI SDK UIMessage without its id, the
 * "ai-sdk/v6" shape that assistant-ui's withFormat decodes on reload.
 * Messages are keyed by (threadId, id).
 */
export type MessageRow = {
  threadId: string;
  id: string;
  parentId: string | null;
  role: "user" | "assistant";
  format: string;
  content: Record<string, unknown>;
  createdAt: string;
};

export interface ChatRepo {
  listThreads(): Promise<ThreadRow[]>;
  createThread(): Promise<ThreadRow>;
  getThread(id: string): Promise<ThreadRow | null>;
  updateThread(
    id: string,
    patch: { title?: string; status?: ThreadStatus },
  ): Promise<ThreadRow | null>;
  deleteThread(id: string): Promise<boolean>;
  listMessages(threadId: string): Promise<MessageRow[]>;
  /** Insert or replace the message with the same (threadId, id). */
  saveMessage(row: Omit<MessageRow, "createdAt">): Promise<void>;
  /** Append one line to the token usage log (never updated or deleted). */
  recordUsage(event: UsageEvent): Promise<void>;
}

export type UsageEvent = {
  threadId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
};
