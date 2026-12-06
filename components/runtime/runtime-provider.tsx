"use client";

import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import {
  AssistantRuntimeProvider,
  useRemoteThreadListRuntime,
} from "@assistant-ui/react";
import type { ReactNode } from "react";
import { attachmentAdapter } from "./attachment-adapter";
import { threadListAdapter } from "./thread-list-adapter";

/**
 * One chat runtime per thread. The transport sends only the new message and
 * its parent id; the server rebuilds the history from its store (JOURNAL D14).
 * AssistantChatTransport creates the thread before sending and passes its
 * remote id as `id`.
 */
function useThreadRuntime() {
  return useChatRuntime({
    adapters: { attachments: attachmentAdapter },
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

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const runtime = useRemoteThreadListRuntime({
    runtimeHook: useThreadRuntime,
    adapter: threadListAdapter,
  });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}
