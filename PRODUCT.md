# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (as designed):** clients of Newable, that is energy and facility managers of commercial buildings (offices, retail, hotels, logistics, healthcare). They want to understand how weather drives the heating and cooling needs of their sites, without opening a weather tool or a spreadsheet.
- **Evaluator:** Newable's CTO. The app is a tech case, demoed live and reviewed as code. It must read as a credible NewFlow feature and stay explainable line by line.

## Product Purpose

A chat page where the user asks, in plain language, about live weather for any place and period, and gets the answer as a **chart inside the conversation**, with 1 to 3 sentences of explanation. Success: the right data, for the right place and dates, charted clearly, quickly, without a wall of text.

## Positioning

Conversational exploration of the data that drives building energy use. The model never handles the numbers: the server fetches Open-Meteo data and builds the chart, so what is shown is exactly what was measured or forecast. It is a first step towards crossing weather with building consumption (degree-days), which is Newable's business.

## Operating Context

- Desktop first (energy managers at work), usable on mobile.
- Questions are short and situational: "this week in Lyon", "rainfall in Paris vs Marseille over the last 3 days".
- Previous chats are kept and can be reopened, renamed or deleted.

## Capabilities and Constraints

- Forecast for 16 days counting today (up to today +15); history back to 1940 (Historical Weather API), up to a year per chart; older periods are refused with an explanation. Out-of-range requests are explained, never silently wrong.
- One server tool (`show_weather_chart`); attachments limited to images and PDF.
- Stack and architecture: see CLAUDE.md. Supabase auth and persistence are planned, not done yet.

## Brand Commitments

- **Newable's visual identity is binding:** tokens, typefaces and tone taken from https://www.newable.energy (recorded in DESIGN.md).
- **Logo:** the user chose to use Newable's own logo files from newable.energy.
- **UI language: French** (labels, suggestions, empty states, errors). The model answers in the user's language.
- Voice, as on newable.energy: plain, factual, measurable ("économies vérifiables"); no hype, no emoji.

## Evidence on Hand

- The brief's example prompts (consigne.md).
- No real customer data, testimonials or figures: none may be invented in the UI.

## Product Principles

1. The chart is the answer; text only explains it.
2. Trust through traceability: show the resolved place, period and data source.
3. Explain limits instead of guessing (out of range, unknown place).
4. Fast and calm: nothing moves unless it helps.
