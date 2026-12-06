import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";
import type { Database } from "./types";

/**
 * Server client bound to the user's session cookies, so every query runs
 * under RLS as that user. One client per request: never share it.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // proxy.ts refreshes the session, so this can be ignored.
        }
      },
    },
  });
}

/** The signed-in user's id, from the verified JWT claims, or null. */
export async function getUserId(
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}
