import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import { z } from "zod";
import { SMALL_MODEL_ID, usageEvent } from "@/lib/ai/models";
import {
  buildTranscript,
  parseSuggestions,
  SUGGESTIONS_INSTRUCTIONS,
} from "@/lib/ai/suggestions";
import { branchUpTo } from "@/lib/chat/history";
import { invalidBody, notFound, requireRepo } from "@/lib/chat/session";

export const runtime = "nodejs";

const bodySchema = z.object({ messageId: z.string().min(1).max(200) });

/**
 * Follow-up questions for the assistant message `messageId`: 0 to 3, never
 * stored. The conversation is read from the store, never from the request
 * body, so the route cannot be used as a free LLM. Any failure gives an empty
 * list: suggestions are a bonus, not part of the answer.
 */
export async function POST(
  req: Request,
  { params }: RouteContext<"/api/threads/[id]/suggestions">,
) {
  const repo = await requireRepo(req);
  if (repo instanceof Response) return repo;

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return invalidBody();
  const threadId = (await params).id;
  const thread = await repo.getThread(threadId);
  if (!thread) return notFound();

  const rows = await repo.listMessages(threadId);
  const last = rows.find((row) => row.id === body.data.messageId);
  if (last?.role !== "assistant") return Response.json({ suggestions: [] });
  const transcript = buildTranscript(branchUpTo(rows, last.id));
  if (!transcript) return Response.json({ suggestions: [] });

  try {
    const result = await generateText({
      model: anthropic(SMALL_MODEL_ID),
      instructions: SUGGESTIONS_INSTRUCTIONS,
      prompt: transcript,
      maxOutputTokens: 150,
      abortSignal: req.signal,
    });
    await repo.recordUsage(usageEvent(threadId, SMALL_MODEL_ID, result.usage));
    return Response.json({ suggestions: parseSuggestions(result.text) });
  } catch (error) {
    console.error("[suggestions]", error);
    return Response.json({ suggestions: [] });
  }
}
