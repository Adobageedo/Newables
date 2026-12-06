import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/types";
import type { ChatRepo, MessageRow, ThreadRow, ThreadStatus } from "./types";

type Client = SupabaseClient<Database>;
type ThreadRecord = Database["public"]["Tables"]["threads"]["Row"];
type MessageRecord = Database["public"]["Tables"]["messages"]["Row"];

const THREAD_COLUMNS = "id, user_id, title, status, created_at, updated_at";
const MESSAGE_COLUMNS =
  "thread_id, id, parent_id, role, format, content, created_at";

/**
 * Chat store on Supabase. The client carries the user's session, so RLS
 * scopes every query to that user: a thread of someone else is simply not
 * found (null / false), which the routes turn into a 404.
 */
export function createChatRepo(supabase: Client): ChatRepo {
  return {
    async listThreads() {
      const { data, error } = await supabase
        .from("threads")
        .select(THREAD_COLUMNS)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data.map(toThread);
    },

    async createThread() {
      // user_id defaults to auth.uid() in the database.
      const { data, error } = await supabase
        .from("threads")
        .insert({})
        .select(THREAD_COLUMNS)
        .single();
      if (error) throw error;
      return toThread(data);
    },

    async getThread(id) {
      const { data, error } = await supabase
        .from("threads")
        .select(THREAD_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? toThread(data) : null;
    },

    async updateThread(id, patch) {
      const { data, error } = await supabase
        .from("threads")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(THREAD_COLUMNS)
        .maybeSingle();
      if (error) throw error;
      return data ? toThread(data) : null;
    },

    async deleteThread(id) {
      // Messages go with it (on delete cascade); usage_events stay.
      const { data, error } = await supabase
        .from("threads")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },

    async listMessages(threadId) {
      const { data, error } = await supabase
        .from("messages")
        .select(MESSAGE_COLUMNS)
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data.map(toMessage);
    },

    async saveMessage(row) {
      const { error } = await supabase.from("messages").upsert(
        {
          thread_id: row.threadId,
          id: row.id,
          parent_id: row.parentId,
          role: row.role,
          format: row.format,
          // A UIMessage is plain JSON (it went through validateUIMessages).
          content: row.content as NonNullable<Json>,
        },
        { onConflict: "thread_id,id" },
      );
      if (error) throw error;
    },

    async recordUsage(event) {
      const { error } = await supabase.from("usage_events").insert({
        thread_id: event.threadId,
        model: event.model,
        input_tokens: event.inputTokens,
        output_tokens: event.outputTokens,
      });
      if (error) throw error;
    },
  };
}

export function toThread(record: ThreadRecord): ThreadRow {
  return {
    id: record.id,
    title: record.title,
    status: record.status as ThreadStatus, // checked by the table constraint
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function toMessage(record: MessageRecord): MessageRow {
  return {
    threadId: record.thread_id,
    id: record.id,
    parentId: record.parent_id,
    role: record.role as MessageRow["role"], // checked by the table constraint
    format: record.format,
    content: record.content as Record<string, unknown>,
    createdAt: record.created_at,
  };
}
