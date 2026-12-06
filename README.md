# Newable · Assistant météo

Ask about the weather in plain language and get the answer as a chart inside the conversation. Next.js, assistant-ui, AI SDK + Anthropic, Open-Meteo, Supabase (Auth + Postgres with RLS).

## What you can ask

- One place, one period: "Quel temps fera-t-il à Lyon cette semaine ?" (daily min–max band, forecast part hatched).
- Hour by hour, two measures: "Température et pluie à Paris demain, heure par heure" (two Y axes).
- Several places: "Compare les températures de Lyon, Paris et Marseille sur les 3 derniers jours".
- Ranking: "Quelle ville a été la plus pluvieuse le mois dernier entre Brest et Nice ?" (one bar per city).
- Before / after: "Cette semaine contre la semaine dernière à Lyon" (two periods overlaid, mean gap).

Supported window: from 92 days ago to today +15 days (Open-Meteo Forecast API). Older or later dates are explained, not drawn. The model never sees the data points: the server fetches Open-Meteo, builds the chart and sends it to the browser; the model gets a short summary.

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

## Deploy (Vercel)

After `vercel link`, `pnpm env:push` copies every variable of `.env.local` to the Vercel project (production and preview; other file or targets: `pnpm env:push .env.prod production`). Values go through stdin and are never printed; secrets are stored as sensitive.

## Checks

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```
