import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/types";
import { createChatRepo } from "./repo";

// Minimal stand-in for the query builder: every call records itself and
// returns the builder; awaiting it (or .single/.maybeSingle) resolves `result`.
function fakeSupabase(result: { data: unknown; error: unknown }) {
  const calls: { method: string; args: unknown[] }[] = [];
  const builder: Record<string, unknown> = {};
  for (const method of [
    "from",
    "select",
    "insert",
    "update",
    "upsert",
    "delete",
    "eq",
    "order",
  ]) {
    builder[method] = vi.fn((...args: unknown[]) => {
      calls.push({ method, args });
      return builder;
    });
  }
  builder.single = builder.maybeSingle = vi.fn(async () => result);
  // The real PostgREST builder is thenable too: that is what `await` resolves.
  // oxlint-disable-next-line unicorn/no-thenable
  builder.then = (resolve: (value: unknown) => unknown) => resolve(result);
  const client = builder as unknown as SupabaseClient<Database>;
  return { client, calls };
}

const threadRecord = {
  id: "t1",
  user_id: "u1",
  title: "Paris",
  status: "regular",
  created_at: "2026-12-06T10:00:00Z",
  updated_at: "2026-12-06T11:00:00Z",
};

describe("createChatRepo", () => {
  it("maps thread rows to the runtime shape, without user_id", async () => {
    const { client, calls } = fakeSupabase({
      data: [threadRecord],
      error: null,
    });
    const threads = await createChatRepo(client).listThreads();
    expect(threads).toEqual([
      {
        id: "t1",
        title: "Paris",
        status: "regular",
        createdAt: "2026-12-06T10:00:00Z",
        updatedAt: "2026-12-06T11:00:00Z",
      },
    ]);
    expect(calls).toContainEqual({
      method: "order",
      args: ["updated_at", { ascending: false }],
    });
  });

  it("returns null for a thread RLS does not let us see", async () => {
    const { client } = fakeSupabase({ data: null, error: null });
    expect(await createChatRepo(client).getThread("other")).toBeNull();
  });

  it("upserts messages on (thread_id, id)", async () => {
    const { client, calls } = fakeSupabase({ data: null, error: null });
    await createChatRepo(client).saveMessage({
      threadId: "t1",
      id: "m1",
      parentId: null,
      role: "user",
      format: "ai-sdk/v6",
      content: { role: "user", parts: [{ type: "text", text: "Météo ?" }] },
    });
    expect(calls).toContainEqual({
      method: "upsert",
      args: [
        {
          thread_id: "t1",
          id: "m1",
          parent_id: null,
          role: "user",
          format: "ai-sdk/v6",
          content: { role: "user", parts: [{ type: "text", text: "Météo ?" }] },
        },
        { onConflict: "thread_id,id" },
      ],
    });
  });

  it("reports a delete that matched no row as not found", async () => {
    const { client } = fakeSupabase({ data: [], error: null });
    expect(await createChatRepo(client).deleteThread("other")).toBe(false);
  });

  it("throws database errors instead of hiding them", async () => {
    const { client } = fakeSupabase({ data: null, error: new Error("boom") });
    await expect(createChatRepo(client).listThreads()).rejects.toThrow("boom");
  });
});
