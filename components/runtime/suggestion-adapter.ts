"use client";

import { useAui, type SuggestionAdapter } from "@assistant-ui/react";
import { useMemo } from "react";

/**
 * Follow-up questions under the last answer. Called by the runtime when a
 * run ends; it sends only the thread and message ids, the server reads the
 * conversation from its store. Empty list = nothing shown.
 */
export function useSuggestionAdapter(): SuggestionAdapter {
  const aui = useAui();
  return useMemo<SuggestionAdapter>(
    () => ({
      async generate({ messages, signal }) {
        const last = messages.at(-1);
        const { remoteId } = aui.threadListItem.getState();
        // No suggestion after a cancelled or failed answer.
        if (!remoteId || last?.role !== "assistant") return [];
        if (last.status?.type !== "complete") return [];

        const res = await fetch(`/api/threads/${remoteId}/suggestions`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messageId: last.id }),
          signal,
        });
        if (!res.ok) return [];
        const { suggestions } = (await res.json()) as { suggestions: string[] };
        return suggestions.map((prompt) => ({ prompt }));
      },
    }),
    [aui],
  );
}
