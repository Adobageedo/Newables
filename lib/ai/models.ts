import type { LanguageModelUsage } from "ai";
import type { UsageEvent } from "@/lib/chat/types";

/** Chat model, set by the MODEL_ID environment variable. */
export const MODEL_ID = process.env.MODEL_ID ?? "claude-sonnet-5-5";

/**
 * Small, cheap model for the side tasks (thread titles, follow-up
 * suggestions): a few words of output, no tools.
 */
export const SMALL_MODEL_ID = "claude-haiku-5-5";

/** Token counts of a model call, as the usage_events table stores them. */
export function usageEvent(
  threadId: string,
  model: string,
  usage: LanguageModelUsage | undefined,
): UsageEvent {
  return {
    threadId,
    model,
    inputTokens: usage?.inputTokens ?? 0,
    outputTokens: usage?.outputTokens ?? 0,
  };
}
