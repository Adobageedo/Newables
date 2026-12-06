"use client";

import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import {
  AssistantRuntimeProvider,
  AuiConfig,
  Suggestions,
  useRemoteThreadListRuntime,
} from "@assistant-ui/react";
import type { ReactNode } from "react";
import { attachmentAdapter } from "./attachment-adapter";
import { useSuggestionAdapter } from "./suggestion-adapter";
import { threadListAdapter } from "./thread-list-adapter";

/**
 * One chat runtime per thread. The transport sends only the new message and
 * its parent id; the server rebuilds the history from its store (JOURNAL D14).
 * AssistantChatTransport creates the thread before sending and passes its
 * remote id as `id`. Follow-up suggestions come from a small model once a
 * run ends (suggestion-adapter.ts).
 */
function useThreadRuntime() {
  const suggestion = useSuggestionAdapter();
  return useChatRuntime({
    adapters: { attachments: attachmentAdapter, suggestion },
    transport: new AssistantChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ id, messages }) => ({
        body: {
          id,
          parentId: messages.at(-2)?.id ?? null,
          message: messages.at(-1),
        },
      }),
    }),
  });
}

// Starter prompts on the empty thread: the brief's examples, in French.
const config = AuiConfig({
  suggestions: Suggestions([
    {
      title: "Températures à Lyon",
      label: "cette semaine",
      prompt: "Comment vont évoluer les températures à Lyon cette semaine ?",
    },
    {
      title: "Pluie à Paris et Marseille",
      label: "sur les 3 derniers jours",
      prompt:
        "Compare les précipitations à Paris et à Marseille sur les 3 derniers jours.",
    },
    {
      title: "La ville la plus chaude",
      label: "le mois dernier, entre Lyon, Lille et Nice",
      prompt:
        "Quelle ville a été la plus chaude le mois dernier entre Lyon, Lille et Nice ?",
    },
  ]),
});

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const runtime = useRemoteThreadListRuntime({
    runtimeHook: useThreadRuntime,
    adapter: threadListAdapter,
  });
  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      {children}
    </AssistantRuntimeProvider>
  );
}
