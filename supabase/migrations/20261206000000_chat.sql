-- Chat persistence: threads, messages (server-written, JOURNAL D14) and an
-- append-only token usage log (JOURNAL D17). RLS on every table: the app only
-- ever talks to Postgres with the user's session (anon/publishable key).

create table public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text,
  status text not null default 'regular' check (status in ('regular', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  thread_id uuid not null references public.threads on delete cascade,
  id text not null,              -- UIMessage id, unique within its thread
  parent_id text,                -- branches (JOURNAL D18)
  role text not null check (role in ('user', 'assistant')),
  format text not null,          -- withFormat key, e.g. "ai-sdk/v6"
  content jsonb not null,        -- UIMessage without its id: text, data-chart parts, tool calls
  created_at timestamptz not null default now(),
  primary key (thread_id, id)    -- no id collision across threads or users (JOURNAL D15)
);

-- No foreign key to threads: deleting a chat does not reset the usage counter.
create table public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  thread_id uuid,
  model text not null,
  input_tokens int not null,
  output_tokens int not null,
  created_at timestamptz not null default now()
);

create index threads_user_updated_idx on public.threads (user_id, updated_at desc);
create index messages_thread_created_idx on public.messages (thread_id, created_at);
create index usage_events_user_created_idx on public.usage_events (user_id, created_at desc);

-- A new message bumps its thread to the top of the list.
create function public.touch_thread() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.threads set updated_at = now() where id = new.thread_id;
  return new;
end;
$$;

create trigger messages_touch_thread
after insert or update on public.messages
for each row execute function public.touch_thread();

alter table public.threads enable row level security;
alter table public.messages enable row level security;
alter table public.usage_events enable row level security;

create policy "own threads" on public.threads for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own messages" on public.messages for all to authenticated
  using (exists (
    select 1 from public.threads t
    where t.id = thread_id and t.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.threads t
    where t.id = thread_id and t.user_id = (select auth.uid())
  ));

-- usage_events: read and insert only, never update or delete.
create policy "read own usage" on public.usage_events for select to authenticated
  using (user_id = (select auth.uid()));
create policy "insert own usage" on public.usage_events for insert to authenticated
  with check (user_id = (select auth.uid()));
