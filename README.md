# Newable · Assistant météo

Ask about the weather in plain language and get the answer as a chart inside the conversation. Next.js, assistant-ui, AI SDK + Anthropic, Open-Meteo, Supabase (Auth + Postgres with RLS).

## Local setup

1. Install: `pnpm i` (Node 22+).
2. Create a Supabase project, then from the repo:
   ```bash
   supabase link --project-ref <ref>
   supabase db push                       # applies supabase/migrations
   supabase gen types typescript --linked > lib/supabase/types.ts
   ```
3. In the Supabase dashboard: *Authentication → Sign In / Providers*, turn **off** "Allow new users to sign up". Then create the demo user under *Authentication → Users → Add user* (tick "Auto confirm").
4. Copy `.env.example` to `.env.local` and fill it in:
   | Variable | Where to find it |
   |---|---|
   | `ANTHROPIC_API_KEY` | console.anthropic.com |
   | `MODEL_ID` | optional, `claude-sonnet-5-5` by default |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → publishable key (`sb_publishable_…`, or the legacy `anon` key) |

   Never use the `service_role` / secret key: every query runs with the user's session under RLS.
5. `pnpm dev`, then open http://localhost:3000 and sign in.

## Checks

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```
