import type { UIMessage } from "ai";
import type { MessageRow } from "./types";

/** Storage format written by assistant-ui's useChatRuntime. Never rename it. */
export const MESSAGE_FORMAT = "ai-sdk/v6";

/**
 * The conversation the model must see: the chain of messages from the root
 * down to `leafId`, following parentId links. Messages are a tree because
 * editing or regenerating creates a branch; only one branch goes to the model.
 */
export function branchUpTo(rows: MessageRow[], leafId: string): MessageRow[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const branch: MessageRow[] = [];
  const seen = new Set<string>();
  let current = byId.get(leafId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    branch.push(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return branch.reverse();
}

export function rowToUIMessage(row: MessageRow): UIMessage {
  return { id: row.id, ...row.content } as UIMessage;
}

export function uiMessageToRow(
  threadId: string,
  message: UIMessage,
  parentId: string | null,
): Omit<MessageRow, "createdAt"> {
  const { id, ...content } = message;
  return {
    threadId,
    id,
    parentId,
    role: message.role === "assistant" ? "assistant" : "user",
    format: MESSAGE_FORMAT,
    content,
  };
}

/** Text parts of a stored message, on one line. Tool and file parts are skipped. */
export function rowText(row: MessageRow): string {
  const parts = row.content.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map((part: { type?: unknown; text?: unknown }) =>
      part.type === "text" && typeof part.text === "string" ? part.text : "",
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
