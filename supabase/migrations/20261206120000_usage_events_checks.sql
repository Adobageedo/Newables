-- usage_events is written with the user's own session (RLS "insert own
-- usage"), so a user could also write to it directly through the REST API.
-- Token counts can never be negative: otherwise one fake line could cancel
-- the real usage and get around a future quota (JOURNAL D17).
alter table public.usage_events
  add constraint usage_events_tokens_non_negative
  check (input_tokens >= 0 and output_tokens >= 0);
