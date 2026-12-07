# Newable · Assistant météo

Ask about the weather in plain language and get the answer as a chart inside the conversation. Next.js, assistant-ui, AI SDK + Anthropic, Open-Meteo, Supabase (Auth + Postgres with RLS).

## What you can ask

- One place, one period: "Quel temps fera-t-il à Lyon cette semaine ?" (daily min–max band, forecast part hatched).
- Hour by hour, two measures: "Température et pluie à Paris demain, heure par heure" (two Y axes).
- Several places: "Compare les températures de Lyon, Paris et Marseille sur les 3 derniers jours".
- Ranking: "Quelle ville a été la plus pluvieuse le mois dernier entre Brest et Nice ?" (one bar per city).
- Before / after: "Cette semaine contre la semaine dernière à Lyon" (two periods overlaid, mean gap).

Supported window: from 1940 to today +15 days, up to a year per chart. Days older than a month come from the Open-Meteo Historical Weather API, the last 30 days and the forecast from the Forecast API, so the usual questions ("this week", "yesterday") need one API only. Dates outside the window are explained, not drawn. The model never sees the data points: the server fetches Open-Meteo, builds the chart and sends it to the browser; the model gets a short summary.

## How it works

```mermaid
sequenceDiagram
    participant B as Browser (assistant-ui)
    participant R as /api/chat (Node)
    participant DB as Supabase (RLS)
    participant C as Claude
    participant OM as Open-Meteo
    B->>R: { threadId, parentId, last message }
    R->>DB: check session and thread, reload the branch, save the user message
    R->>C: streamText(history, tool show_weather_chart)
    C->>R: show_weather_chart(places, periods, variables, chart type)
    R->>OM: geocode + archive (older than 30 days) and forecast (last 30 days onwards), in parallel
    R-->>B: data-chart part (the ChartSpec, streamed directly)
    R->>C: short summary (min / max / mean per series)
    C-->>B: 1 to 3 sentences, streamed
    R->>DB: onEnd: assistant message + token usage
```

- **One tool that does everything.** Claude describes the chart it wants (places, one or two periods, variables, aggregation, chart type: line, bars, area or min–max band). The server geocodes, fetches, builds the chart and streams it to the browser. Claude only gets a summary of a few hundred bytes, so the data never goes through its tokens: faster, cheaper, and no copied figures. The chart shape is still decided by the model (the brief's bonus), through constrained parameters validated by zod.
- **The server owns the history.** The browser sends only its new message and the id of its parent; `/api/chat` reloads the branch from Supabase and saves both messages. A client cannot inject a fake assistant message or tool result. Edits and regenerations create branches.
- **Untrusted model output.** Markdown is rendered without raw HTML and without images (an image URL chosen by the model could leak data after a prompt injection); links get `rel="noopener noreferrer nofollow"`. The system prompt keeps the assistant on weather: unsupported data, mixed and unrelated requests are answered in one or two sentences.
- **Access.** Supabase Auth with sign-ups disabled (the Anthropic key is paid), Row Level Security on every table, only the publishable key. Each answer records its token usage in an append-only table, ready for a per-user quota.
- **Performance.** Recharts is loaded on demand (`next/dynamic`), charts are memoized so streamed tokens do not re-render them, series are capped at 500 points, Open-Meteo calls run in parallel and are cached (15 minutes for forecasts, a day for past days). Side tasks (thread titles, follow-up questions) use a small model.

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

`pnpm test` runs Vitest without network or real model: the Open-Meteo layer against recorded responses, the chart builder, the tool with a mocked `fetch`, the date window, the chat store and branches, the markdown sanitising (real component), the system prompt and the deploy script.

## Known limits

- **Dates:** 1940 to today +15 days, at most 366 days per period. Past days are reanalysis (ERA5 and ECMWF IFS, about 9 to 25 km), not station readings.
- **Per chart:** up to 5 places, 2 variables, 2 periods of the same length. Calculations are limited to mean, min, max and sum per place.
- **Variables:** temperature (mean, max, min), rain, wind, humidity, cloud cover. No UV, snow, air quality, no 30-year climate normals.
- **Attachments:** images and PDF go to Claude with the message they are sent with, but are not stored: on reload, and on later turns, the message only keeps the file name.
- **Geocoding:** first match, filtered by country when known; Claude names the resolved place when it is ambiguous.
- **Open-Meteo:** free for non-commercial use, about 10,000 calls a day.
- **Supabase free tier:** the project pauses after 7 days without activity.
- **Admin page (`/admin`):** a consumption dashboard on fictional data, with no backend yet. Any signed-in user can open it (no admin role), and costs use an indicative price.

## With more time

- Per-user quota on top of `usage_events` (no schema change needed).
- Automated prompt evaluations in CI (questions with expected tool calls).
- Heating and cooling degree-days, closer to Newable's use case.
- Trimming old tool calls from long conversations.

## Project docs

[PLAN.md](PLAN.md) (steps and tests), [JOURNAL.md](JOURNAL.md) (every decision, in French), [DESIGN.md](DESIGN.md) (design system), [PRODUCT.md](PRODUCT.md).
