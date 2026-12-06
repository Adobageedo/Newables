import { anthropic } from "@ai-sdk/anthropic";
import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  stepCountIs,
  streamText,
  toUIMessageStream,
  validateUIMessages,
  type LanguageModelUsage,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { buildTools } from "@/lib/ai/tools";
import {
  UNSUPPORTED_ATTACHMENT_MESSAGE,
  unsupportedAttachments,
  withoutFiles,
} from "@/lib/chat/attachments";
import { branchUpTo, rowToUIMessage, uiMessageToRow } from "@/lib/chat/history";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat/limits";
import { getUserRepo, unauthorized } from "@/lib/chat/session";
import { isAllowedRequestContext } from "../request-context";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL_ID = process.env.MODEL_ID ?? "claude-sonnet-5-5";

// The client sends only the new message and the id of its parent. The history
// is rebuilt from the store: a client cannot inject fake assistant messages or
// tool results (JOURNAL D14).
const bodySchema = z.object({
  id: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  message: z
    .object({
      id: z.string().min(1),
      role: z.literal("user"),
      parts: z.array(z.unknown()).min(1),
    })
    .passthrough(),
});

export async function POST(req: Request) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const repo = await getUserRepo();
  if (!repo) return unauthorized();

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const { id: threadId, parentId } = body.data;

  const thread = await repo.getThread(threadId);
  if (!thread) return Response.json({ error: "Not found" }, { status: 404 });

  const rows = await repo.listMessages(threadId);
  if (parentId && !rows.some((row) => row.id === parentId)) {
    return Response.json({ error: "Unknown parent" }, { status: 400 });
  }
  const existing = rows.find((row) => row.id === body.data.message.id);
  if (existing && existing.role !== "user") {
    return Response.json({ error: "Invalid message" }, { status: 400 });
  }

  const history = parentId
    ? branchUpTo(rows, parentId).map(rowToUIMessage)
    : [];
  let messages: UIMessage[];
  try {
    messages = await validateUIMessages({
      messages: [...history, body.data.message],
    });
  } catch {
    return Response.json({ error: "Invalid message" }, { status: 400 });
  }
  const userMessage = messages[messages.length - 1];
  const text = userMessage.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
  // Plain-text bodies: the chat UI shows them as the message error.
  if (text.length > MAX_MESSAGE_LENGTH) {
    return new Response(
      `Votre message est trop long (${MAX_MESSAGE_LENGTH} caractères au maximum).`,
      { status: 413 },
    );
  }
  if (unsupportedAttachments(userMessage).length > 0) {
    return new Response(UNSUPPORTED_ATTACHMENT_MESSAGE, { status: 415 });
  }

  // The model gets the attached files now; the store keeps only their names.
  await repo.saveMessage(
    uiMessageToRow(threadId, withoutFiles(userMessage), parentId),
  );

  const onError = (error: unknown) => {
    console.error("[chat]", error);
    return "L'assistant n'a pas pu répondre. Réessayez dans un instant.";
  };
  let usage: PromiseLike<LanguageModelUsage> | undefined;

  // The tool writes the chart ("data-chart" part) into this stream itself;
  // the model's own output is merged into it.
  const stream = createUIMessageStream({
    originalMessages: messages,
    generateId,
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      const result = streamText({
        model: anthropic(MODEL_ID),
        instructions: buildSystemPrompt(new Date()),
        messages: await convertToModelMessages(messages),
        tools: buildTools(writer),
        abortSignal: req.signal,
        maxOutputTokens: 1024,
        stopWhen: stepCountIs(3),
      });
      usage = result.totalUsage;
      writer.merge(
        toUIMessageStream({
          stream: result.stream,
          sendStart: false,
          onError,
          // Tool errors are safe WeatherError texts (lib/ai/tools.ts): the
          // model needs them to explain what went wrong.
          redactToolErrors: false,
        }),
      );
    },
    onEnd: async ({ responseMessage }) => {
      if (responseMessage.parts.length > 0) {
        await repo.saveMessage(
          uiMessageToRow(threadId, responseMessage, userMessage.id),
        );
      }
      const total = await usage;
      await repo.recordUsage({
        threadId,
        model: MODEL_ID,
        inputTokens: total?.inputTokens ?? 0,
        outputTokens: total?.outputTokens ?? 0,
      });
    },
    onError,
  });

  return createUIMessageStreamResponse({
    stream,
    // Read a copy of the stream on the server too, so onEnd runs even if the
    // client goes away before the end of the response.
    consumeSseStream: ({ stream }) => consumeStream({ stream }),
  });
}
