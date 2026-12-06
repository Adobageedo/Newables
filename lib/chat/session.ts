import "server-only";
import { createClient, getUserId } from "@/lib/supabase/server";
import { createChatRepo } from "./repo";

/**
 * The chat store of the signed-in user, or null without a session (the route
 * then answers 401). Every query of this repo runs under RLS as that user.
 */
export async function getUserRepo() {
  const supabase = await createClient();
  const userId = await getUserId(supabase);
  if (!userId) return null;
  return createChatRepo(supabase);
}

export const unauthorized = () =>
  Response.json({ error: "Unauthorized" }, { status: 401 });
