# CLAUDE.md / AGENTS.md

Weather chat: a chat page where the user asks an LLM about live weather in plain language and gets the answer back as a **chart inside the conversation**. This is a tech case for Newable. The brief is in [consigne.md](consigne.md). **Follow [PLAN.md](PLAN.md) step by step**: each step lists its tests and exit criteria. Design decisions and their reasons are in [JOURNAL.md](JOURNAL.md). **Append every new decision, or any change to an existing one, to JOURNAL.md** (decision log plus a session entry, in French).

**Design**: the UI follows Newable's own identity (extracted from newable.energy). Product truth is in [PRODUCT.md](PRODUCT.md), the design system (tokens, type, components, rules) in [DESIGN.md](DESIGN.md). Read DESIGN.md before any UI change.

> The code will be **demoed and defended live** in front of the CTO. Keep it small and readable, and make sure every line can be explained. Choose the boring, obvious solution over a clever one.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript `strict`, **Node 22+** | One deploy for the UI and the API; Node runtime (no Edge) |
| Chat UI | **assistant-ui** (`@assistant-ui/react`, `@assistant-ui/ai-sdk`, `@assistant-ui/react-markdown`), shadcn registry components (`components/assistant-ui/elements/*.aui.tsx`) | Streaming, composer, thread list and part rendering out of the box |
| LLM | **AI SDK v7** + `@ai-sdk/anthropic`; model set by `MODEL_ID` (default `claude-sonnet-5-5`) | Recommended by the brief |
| Tools | **Classic AI SDK tools, no Code Mode** (JOURNAL D13): one server-side tool `show_weather_chart` | The model describes the chart it wants; the server fetches the data, builds the chart and streams it to the client. Only a small summary returns to the model |
| Weather | Open-Meteo: Geocoding, Historical Weather API (days older than 30 days, from 1940) and Forecast API (last 30 days to +15 days, 16 forecast days counting today), JOURNAL D41, D47. No key | Suggested by the brief |
| Charts | Recharts used directly (JOURNAL D37), **lazy-loaded** | Declarative, so a `ChartSpec` maps directly onto it |
| Validation | `zod` at every boundary | One schema gives the tool input for the LLM, runtime checks and types |
| Auth + DB | **Supabase** (Auth with **sign-ups disabled**, Postgres + RLS, `@supabase/ssr`, CLI migrations) | Managed auth and a DB we own; closed sign-ups protect the paid Anthropic key |
| assistant-ui runtime | `useRemoteThreadListRuntime` + our `RemoteThreadListAdapter` (threads) + our **read-only** `ThreadHistoryAdapter` with `withFormat`; `useChatRuntime` is the per-thread runtime. **Messages are written by the server** in `/api/chat` (JOURNAL D14) | The server is the single source of truth for history |
| Tests | Vitest (pure logic, chart building, tool `execute` with mocked `fetch`, route with the AI SDK mock model) | Deterministic tests of the risky parts, no real LLM |
| Hosting | Vercel (Node runtime) + Supabase Cloud | |

Look up current APIs before coding against them; do not write them from memory, since they changed recently:
- https://www.assistant-ui.com/llms.txt
- https://ai-sdk.dev/llms.txt
- https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence
- https://open-meteo.com/en/docs
- https://supabase.com/docs

## Commands

```bash
pnpm dev          # local dev, http://localhost:3000
pnpm build        # production build (must pass before any commit)
pnpm lint         # oxlint + oxfmt --check (pnpm format:fix to format)
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run
```

## Architecture

```
app/
  page.tsx                    # chat page (ThreadList + Thread), auth required
  login/page.tsx              # Supabase email/password login
  api/chat/route.ts           # POST, runtime=nodejs: auth, thread ownership, history from DB, streamText, persistence in onEnd
  api/threads/...             # thread CRUD + GET messages (read-only; user-session Supabase client, RLS enforced)
  api/threads/[id]/title/    # POST: names the thread with a small model from its stored first message
  api/threads/[id]/suggestions/ # POST { messageId }: 0-3 follow-up questions from the stored branch
components/
  assistant-ui/               # registry components (thread, thread-list, markdown-text…)
  runtime/
    runtime-provider.tsx      # useRemoteThreadListRuntime + useChatRuntime; transport sends { id, parentId, message }
    thread-list-adapter.ts    # RemoteThreadListAdapter -> /api/threads, + read-only ThreadHistoryAdapter (withFormat)
    suggestion-adapter.ts     # SuggestionAdapter -> /api/threads/[id]/suggestions after each run
  weather/
    weather-chart.tsx         # pure renderer of a ChartSpec (lazy-loaded Recharts)
    weather-tool-ui.tsx       # loading / error state of the show_weather_chart tool call
lib/
  ai/
    tools.ts                  # buildTools(writer): show_weather_chart
    prompt.ts                 # system prompt (today's date + tz, tool rules)
    models.ts                 # MODEL_ID (chat), SMALL_MODEL_ID (titles, suggestions), usageEvent()
    title.ts                  # thread title: first user message -> cleaned title (pure)
    suggestions.ts            # follow-up questions: transcript in, 0-3 questions out (pure)
  chart/schema.ts             # ChartSpec zod schema (shared client/server)
  chart/build.ts              # buildChartSpec: weather data -> ChartSpec (pure)
  chart/rows.ts               # mergeSeries: ChartSpec -> Recharts rows (pure)
  chart/format.ts             # every French chart label: dates, ticks, values, aria text
  weather/                    # geocode, date-range, variables, open-meteo (archive + forecast), stats, downsample, errors (server-only)
  chat/types.ts               # ChatRepo interface, ThreadRow, MessageRow
  chat/repo.ts                # createChatRepo(supabase): ChatRepo on Supabase, under the user's RLS
  chat/session.ts             # requireRepo(req?): user's repo, or the 403/401 response; notFound, invalidBody
  chat/history.ts             # branchUpTo (rebuild one branch from parent_id), UIMessage <-> row ("ai-sdk/v6")
  supabase/                   # server.ts (cookie-bound client, getUserId via getClaims), env.ts, types.ts (generated)
proxy.ts                      # refreshes the Supabase session, redirects to /login (Next 16 "middleware")
supabase/migrations/          # SQL migrations (threads, messages, usage_events, RLS policies)
```

### Request flow

1. The client sends **only the last message**, its parent id and the thread id: `{ id, parentId, message }`.
2. `/api/chat` checks auth (401) and that the thread belongs to the user (404, RLS select). *(Future: quota check, 429.)*
3. The route **reloads the branch ending at `parentId` from the store** (`branchUpTo`), appends the new message and runs `validateUIMessages`. History never comes from the request body. The user message is saved. Edits and regenerations create branches.
4. `streamText` runs inside `createUIMessageStream` with one tool, `show_weather_chart`. The model passes locations, dates, variables, aggregation and chart type.
5. The tool geocodes and fetches Open-Meteo in parallel, builds a `ChartSpec` with `buildChartSpec`, and writes a `data-chart` part **straight to the client stream**. The data never passes through the model's tokens.
6. The tool returns a **small summary** (resolved places, source, min/max/mean/sum per series); the model writes 1–3 sentences in the user's language.
7. `onEnd` saves the assistant message and the token usage (`usage_events`). `result.consumeStream()` makes it run even if the tab is closed.
8. The client renders `data-chart` parts with `WeatherChart`; on reload, the history adapter's `load` reads the saved messages.

### Key invariants

- **The server is the single source of truth for chat history.** The client never writes messages; only `/api/chat` does. Messages are keyed by `(thread_id, id)`.
- **The LLM never does date arithmetic unaided.** The prompt gives it today's date and timezone, and `date-range.ts` re-validates on the server.
- **Supported window**: from 1940-01-01 to today +15 days, at most 366 days per period (JOURNAL D41). Days older than 30 days come from the Historical Weather API, the last 30 days and the forecast from the Forecast API (`splitBySource`, D47); each request has an 8 s timeout and one retry. Older dates throw `TOO_OLD` ("impossible d'obtenir la météo aussi ancienne"), later ones `OUT_OF_RANGE`, longer periods `INVALID_RANGE`. Out of range throws a `WeatherError` with a message written for the LLM, which explains it to the user. The route never returns a 500 because of weather data.
- **The LLM never handles weather data.** It only fills constrained tool parameters (zod: up to 5 locations, 1–2 periods of equal length, 1–2 whitelisted variables, chart type, aggregation). The server builds the `ChartSpec`; the renderer is a pure function of it.
- **Model output is untrusted.** Markdown is rendered without raw HTML (no `rehype-raw`), without images (exfiltration vector), with the default URL filter and `rel="noopener noreferrer nofollow"` links.
- **Cost is capped per request** (`maxOutputTokens`, `stepCountIs(3)`, message length) and every reply records its token usage in the append-only `usage_events` table, so a per-user quota can be added without schema change (PLAN.md, "Évolution prévue : quota").
- **No weather table in Supabase** (JOURNAL D11): call Open-Meteo directly with the Next fetch cache (15 min for the Forecast API, 24 h for the archive; cache key uses coordinates rounded to 2 decimals). Chart points are already persisted in `messages.content`.
- At most about 500 points per series. Periods over 16 days are fetched daily (`MAX_HOURLY_DAYS`, JOURNAL D42), so `downsample.ts` is only a safety net (it sums rain). The summary for the model is computed on every point, before downsampling.
- Attached files go to the model with their message but are never stored (JOURNAL D44).
- **Fallback**: if server-side persistence does not work with assistant-ui (step 0 of the plan), the client persists through `withFormat.append`, validated on the server; the history sent to the model is still reloaded from Supabase.

## Conventions

- TypeScript `strict`; no `any`. Types come from `z.infer` and zod schemas sit at every boundary (LLM input, HTTP responses).
- Keep pure logic in `lib/`, free of React and Next imports, and unit-test it there.
- Server-only code (`lib/weather/*`, the route) never gets imported by client components. Use `import "server-only"` where relevant.
- Components stay small; client components only where interactivity is needed.
- UI: **French** copy. Colours, radius, shadows, typefaces and easing are defined once in `app/styles/tokens.css` (the only file with raw values: a `--palette-*` layer holds each colour once, semantic tokens point at it; `app/globals.css` maps them to Tailwind utilities, fonts live in `app/fonts.ts`). Components use token classes only: a test (`lib/design/no-raw-colors.test.ts`) fails on any hex, oklch or Tailwind palette hue elsewhere. Charts use `--chart-1..5` in order; a forecast segment is marked with the amber hatching (DESIGN.md, signature move). No eyebrow label above headings.
- Supabase: RLS on every table; the app only uses the anon/publishable key with the user's session. **Never** the `service_role` key. Schema changes only go through `supabase/migrations/`, followed by `supabase gen types`.
- Do not edit generated `components/assistant-ui/*` unless it is needed; compose around them.
- No new dependency without a reason that can be stated in one line.
- Commit messages: conventional commits (`feat:`, `fix:`, `chore:`…), one logical change per commit, so the history reads well during the review.

## Env

```
ANTHROPIC_API_KEY=
MODEL_ID=claude-sonnet-5-5
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Never commit `.env*` (only `.env.example`).

## Definition of done (every task)

`pnpm typecheck && pnpm lint && pnpm test && pnpm build` all pass, the feature has been tried by hand in the browser with at least one of the brief's example prompts, and the README is updated if behaviour or setup changed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
