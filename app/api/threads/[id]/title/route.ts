import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import { SMALL_MODEL_ID } from "@/lib/ai/models";
import {
  cleanTitle,
  fallbackTitle,
  firstUserText,
  TITLE_INSTRUCTIONS,
} from "@/lib/ai/title";
import { getUserRepo, unauthorized } from "@/lib/chat/session";
import { isAllowedRequestContext } from "../../../request-context";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

/**
 * Names the thread from its first user message, read from the store (never
 * from the request body), saves the title and returns it. Called by the
 * thread list adapter's generateTitle.
 */
export async function POST(req: Request, { params }: Context) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const repo = await getUserRepo();
  if (!repo) return unauthorized();

  const threadId = (await params).id;
  const thread = await repo.getThread(threadId);
  if (!thread) return Response.json({ error: "Not found" }, { status: 404 });
  // Already named (by an earlier call or by the user): no new model call.
  if (thread.title) return Response.json({ title: thread.title });

  // The first call can arrive before /api/chat has saved the message;
  // assistant-ui calls again once the run ends.
  const text = firstUserText(await repo.listMessages(threadId));
  if (!text) return Response.json({ title: null });

  let title = "";
  try {
    const result = await generateText({
      model: anthropic(SMALL_MODEL_ID),
      instructions: TITLE_INSTRUCTIONS,
      prompt: text,
      maxOutputTokens: 30,
      abortSignal: req.signal,
    });
    title = cleanTitle(result.text);
    await repo.recordUsage({
      threadId,
      model: SMALL_MODEL_ID,
      inputTokens: result.usage.inputTokens ?? 0,
      outputTokens: result.usage.outputTokens ?? 0,
    });
  } catch (error) {
    console.error("[title]", error);
  }

  const saved = await repo.updateThread(threadId, {
    title: title || fallbackTitle(text),
  });
  return Response.json({ title: saved?.title ?? null });
}
