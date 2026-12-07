import "server-only";
import { createClient, getUserId } from "@/lib/supabase/server";
import { createChatRepo } from "./repo";
import type { ChatRepo } from "./types";

/**
 * The chat store of the signed-in user, or null without a session (the route
 * then answers 401). Every query of this repo runs under RLS as that user.
 */
export async function getUserRepo(): Promise<ChatRepo | null> {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) return null;
  return createChatRepo(supabase);
}

/** JSON error body, the same shape on every route. */
export const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status });

export const notFound = () => jsonError("Not found", 404);
export const invalidBody = () => jsonError("Invalid body", 400);

/**
 * Refuses cross-origin browser requests (CSRF) on the routes that write or
 * call the model, so another site cannot use a signed-in visitor's session.
 * Not authentication: the session is checked too (401). Requests without
 * these headers (curl, scripts) pass here and stop there.
 */
export function isAllowedRequestContext(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite !== null) {
    return fetchSite === "same-origin" || fetchSite === "none";
  }

  const origin = req.headers.get("origin");
  if (origin === null) return true;

  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}

/**
 * Start of every API route: the user's chat store, or the response to send
 * instead. Routes that write or call the model pass `req`, to refuse a
 * cross-site request (403); read-only routes call it without. No session: 401.
 */
export async function requireRepo(req?: Request): Promise<ChatRepo | Response> {
  if (req && !isAllowedRequestContext(req)) return jsonError("Forbidden", 403);
  return (await getUserRepo()) ?? jsonError("Unauthorized", 401);
}
