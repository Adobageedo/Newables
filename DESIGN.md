---
name: Newable · Assistant météo
description: Newable's brand applied to a working weather chat; the answer is a chart, always traceable to its place, period and source.
colors:
  cream: "oklch(97.4% 0.01 81.8)"
  cream-card: "oklch(98.8% 0.006 81.8)"
  cream-surface: "oklch(94.7% 0.014 81.8)"
  cream-muted: "oklch(94% 0.012 81.8)"
  cream-line: "oklch(90% 0.016 81.8)"
  ink: "oklch(26.9% 0.052 165.7)"
  ink-raised: "oklch(31% 0.05 165.7)"
  ink-muted-text: "oklch(47% 0.038 165.7)"
  ink-ring: "oklch(45% 0.06 165.7)"
  rail-muted-text: "oklch(78% 0.03 120)"
  rail-line: "oklch(100% 0 0 / 0.12)"
  signal: "oklch(80.4% 0.109 64.3)"
  destructive: "oklch(57.7% 0.245 27.325)"
  chart-1-ink: "oklch(26.9% 0.052 165.7)"
  chart-2-green: "oklch(52% 0.075 160)"
  chart-3-signal: "oklch(80.4% 0.109 64.3)"
  chart-4-olive: "oklch(68% 0.08 120)"
  chart-5-deep-green: "oklch(40% 0.05 165)"
typography:
  display:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  title:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
  data:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.67
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  header: "64px"
  thread-max: "44rem"
components:
  rail:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
  rail-item:
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 10px"
  rail-item-active:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.cream}"
  composer:
    backgroundColor: "{colors.cream-muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "8px"
  button-send:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    size: "28px"
  suggestion:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px"
  user-message:
    backgroundColor: "{colors.cream-muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "8px 16px"
  provenance-line:
    textColor: "{colors.ink-muted-text}"
    typography: "{typography.data}"
---

# Design System: Newable · Assistant météo

## Overview

**Creative North Star: "The Verifiable Answer"**

This is Newable's own identity (taken from newable.energy, a shadcn / Tailwind v4 theme) applied to a working chat screen. The world lends type, palette, density and one signature move; it never lends marketing layout or controls. The screen is a calm cream workspace beside an ink-green rail, and it refuses the grey template chat: every neutral is warm cream, every text color is ink green.

The voice of newable.energy is "économies vérifiables", and the visual system carries it as traceability. Whatever the app shows, data or a claim about data, sits next to its source, resolved place and period, set in monospace. Amber, the sun of the logo, is rare: it marks what must be noticed (selection, the source link, the forecast part of a series).

Density is operational: 14px list rows, 32px rail items, one 44rem reading column. Motion is limited to short fades on entry (150 to 200ms) and is disabled under reduced motion. The UI language is French.

**Key Characteristics:**
- Cream ground, ink-green text and rail, amber used sparingly.
- Space Grotesk headings, DM Sans text, JetBrains Mono for data and provenance with tabular numerals.
- The rail is an ink island that re-scopes the generic tokens.
- The source is always visible under a chart, in mono; place and period live in the title and axes (D40).
- Gently curved corners (8px base), soft ink-tinted shadows, no hard edges or offsets.

### Where styles live

| File | Role |
|---|---|
| `app/styles/tokens.css` | **The only file with raw values**, in two layers: the palette (`--palette-*`, each colour once, plus typefaces and easing), then the semantic tokens of `:root`, `.dark` and the rail's ink island, which only point at the palette |
| `app/globals.css` | Wiring only (`var(--…)`): Tailwind imports, `@theme inline` mapping tokens to utilities, semantic utilities (`text-data`, `chart-card`), base styles |
| `app/fonts.ts` | The three `next/font` declarations, exported as `fontVariables` for `<html>` (tokens.css reads them in `:root`) |
| `lib/chart/palette.ts` | Chart series colours for TypeScript, as `var(--chart-n)` references |

Components use Tailwind token classes (`bg-surface`, `text-ink-muted`, `text-data`) and never raw values. `lib/design/no-raw-colors.test.ts` fails on any hex, `oklch()`/`rgb()`/`hsl()` or Tailwind palette hue (`text-red-500`…) outside `tokens.css`; black and white stay allowed for scrims. A repeated class list becomes a named `@utility` in `globals.css`.

## Colors

A warm, two-family palette: cream neutrals and ink greens, with one amber signal.

### Primary
- **Ink Green** (`ink`): all text, the primary button and send button, the shell rail background, and series 1 in charts. It is the brand's dark surface color on newable.energy.

### Secondary
- **Signal Amber** (`signal`): text selection (at 45% alpha), the underline of source links in the rail footer, the sidebar primary, and (rule below) the forecast marking in charts. Text placed on amber is always ink.

### Neutral
- **Cream** (`cream`): the page ground and text on ink.
- **Cream Card** (`cream-card`): cards and popovers, one step lighter than the ground.
- **Cream Surface / Cream Muted** (`cream-surface`, `cream-muted`): user message bubbles, composer tint (muted at 30% over the ground), hover fills, secondary and accent.
- **Cream Line** (`cream-line`): borders and input strokes on the cream ground.
- **Ink Muted Text** (`ink-muted-text`): secondary text, breadcrumb parent, suggestion descriptions.
- **Ink Raised** (`ink-raised`): hover and active fills inside the rail.
- **Rail Muted Text / Rail Line** (`rail-muted-text`, `rail-line`): secondary text and hairlines inside the rail.
- **Ink Ring** (`ink-ring`): focus outlines on cream.

### Chart series
Fixed order, never reshuffled: `chart-1-ink`, `chart-2-green`, `chart-3-signal`, `chart-4-olive`, `chart-5-deep-green`. Use them through `var(--chart-1)` … `var(--chart-5)` so the dark theme can remap them (`.dark` lifts chart-1 to light cream).

### Named Rules
**The Sun Is Rare Rule.** Amber marks only what must be noticed: selection, the source link, the forecast. Never a fill for buttons, headers or large areas.

**The No Grey Rule.** No neutral grey anywhere. Neutrals are cream (hue 81.8), dark tones are ink green (hue 165.7). A new component reaches for the tokens, never for Tailwind's `gray`, `zinc` or `amber-500`.

**The Ink Island Rule.** The rail is ink. `[data-sidebar="sidebar"]` re-scopes `--foreground`, `--muted`, `--muted-foreground`, `--accent`, `--border`, `--input` and `--ring` to their ink values, like the `.dark` sections of newable.energy, so generic components (search, thread list, buttons) work inside it unchanged. Portalled popovers keep the page tokens.

### Dark theme
`.dark` tokens exist (ported from the site): ink ground `oklch(21% 0.045 165.7)`, cream text, ink cards, rail at `oklch(17% 0.04 165.7)`. The shipped app runs light.

## Typography

**Display Font:** Space Grotesk (500, 600, 700), with ui-sans-serif fallback
**Body Font:** DM Sans (optical sizing on), with ui-sans-serif fallback
**Label/Mono Font:** JetBrains Mono (400, 500), with ui-monospace fallback

**Character:** A geometric, slightly technical grotesk for headings over a soft humanist sans; monospace is reserved for facts (sources, dates, values) so data reads as data.

Fonts load through `next/font` as `--font-space-grotesk`, `--font-dm-sans`, `--font-jetbrains-mono`, on `<html>`. `tokens.css` builds the three stacks once (`--typeface-display`, `--typeface-sans`, `--typeface-mono`); Tailwind exposes them as `font-display`, `font-sans` and `font-mono`, and plain CSS or TypeScript (Recharts ticks) uses `var(--typeface-…)`. All `h1`–`h4` get Space Grotesk, `-0.025em` tracking and `text-wrap: balance` from the base layer.

### Hierarchy
- **Display** (600, 1.875rem mobile / 2.25rem from `sm`): the empty-state heading only.
- **Body** (400, 1rem, relaxed leading): message text, welcome paragraph (max 60ch), composer input.
- **Title** (400, 0.875rem): rail items, suggestions, breadcrumb, menus.
- **Label** (500, 0.75rem): thread-group dates in the rail ("Aujourd'hui").
- **Data** (JetBrains Mono 400, 0.75rem, tabular numerals): provenance lines, source footer, axis values. Inline code uses mono at 0.85em; compact mono helpers go down to 11px.

### Named Rules
**The Facts In Mono Rule.** Sources, resolved places, periods, dates and numeric values are JetBrains Mono with `tabular-nums`. Prose is never mono.

**The No Kicker Rule.** No eyebrow or kicker label above a heading. The marketing site uses `.text-eyebrow`; the app does not.

## Layout

A two-pane shell: a fixed ink rail on the left (collapsible; an off-canvas sheet on mobile, opened from the header trigger) and a cream workspace. The workspace header is 64px with a bottom hairline, holding the rail trigger, a vertical separator and the breadcrumb "Assistant météo > <thread title>" (the parent crumb hides below `sm`).

The conversation is one centered column, max 44rem, 16px side padding, 24px between messages. On an empty thread the welcome block, composer and starter prompts sit vertically centered; once messages exist, the composer is sticky at the bottom on the cream ground. Rhythm steps are 8 / 16 / 24px. Desktop first, fully usable on mobile.

## Elevation & Depth

Mostly flat: depth comes from tonal layering (cream ground, lighter cream cards, ink rail) and hairline borders. Two shadow tokens exist for raised elements, both tinted with ink rather than black, both soft and long; they are not yet applied in the shipped shell and are the vocabulary for the chart card and overlays.

### Shadow Vocabulary
- **Soft** (`shadow-soft`, `--elevation-soft`): resting cards, the upcoming chart container.
- **Lift** (`shadow-lift`, `--elevation-lift`): floating layers (popovers, dialogs, a hovered chart).

### Named Rules
**The Ink Shadow Rule.** Shadows are ink-tinted and blurred. No black shadows, no hard offset shadows.

## Shapes

Gently curved corners from one base radius (0.5rem): `sm` 4px, `md` 6px for rows and suggestions, `lg` 8px for buttons and inputs, `xl` 12px for menus, `2xl` 16px for the composer and user bubbles. Round controls (send, dictate, scroll-to-bottom) are full circles. Borders are 1px hairlines in `cream-line` (or `rail-line` in the rail); the composer border is ink at 10%, 25% on focus.

The logo's diagonal amber hatching is the system's one graphic motif, reserved for marking forecast data (see Components).

## Components

### Rail (shell)
- **Style:** ink background, white Newable logo (`public/brand/newable-logo-white.png`, 24px tall) above "Assistant météo" in cream at 70%.
- **Items:** 32px rows, 6px radius, title type; hover and active fill `ink-raised`. "Nouvelle conversation" (button `emphasis`, see below), a search field, then threads grouped by date with label-type group headers.
- **Footer:** a provenance line in mono: "Données Open-Meteo · Prévisions 16 jours · historique depuis 1940", with the source link underlined in amber (4px offset, 2px on hover).

### Buttons
One component, `components/ui/button.tsx`, with variants; never a one-off class list. `default` (ink fill) for the primary action of a form, `ghost` for quiet row actions, `outline` for secondary actions. **`emphasis`** is the main action of an area (e.g. "Nouvelle conversation" in the rail): always a full `foreground` fill with `foreground-inverse` text, growing by 2% on hover (not under reduced motion). Both tokens are re-scoped in the rail, so the same variant is cream-on-ink there and ink-on-cream on the page. Never amber.

### Composer
- **Style:** 16px radius, ink 10% hairline, cream-muted tint at 30%, 8px padding, 1rem input text, placeholder at 60% muted.
- **Focus:** border deepens to ink 25%; no glow.
- **Send:** 28px ink circle with an arrow icon.

### Starter prompts
- **Style:** a plain list under the composer, not cards: title in ink, description in muted text, 6px-radius row with a 3% ink hover fill and a 1px ring on focus. Three French prompts from the brief.

### Messages
- **User:** cream-muted bubble, 16px radius, right-aligned.
- **Assistant:** unboxed text on the ground, relaxed leading; charts and provenance sit inline.

### Provenance line (signature)
Every chart ends with one short mono line naming its source: "Données Open-Meteo" (data type, muted ink). Place and period are not repeated there: the title and the axes already carry them, and the resolved place is named in the answer text (D40). This is the visual form of "économies vérifiables".

### Weather chart (next component; rules fixed ahead of the build)
- Container: card on `cream-card`, 8px radius, `shadow-soft`, provenance line beneath.
- Series colors in the fixed order chart-1..chart-5.
- **The Measured Versus Forecast Rule.** The measured part of a series is a solid line; the forecast part of the same series is marked with the logo's diagonal amber hatching (a hatched band or pattern fill behind the forecast range, in `signal`). The boundary is today; the two parts never share a treatment.
- Axis ticks and tooltip values in mono with tabular numerals.
- **Temperature over several days is a min–max band** (one band per day, the mean as a line with dots), not an hourly zigzag; the hourly line is for "heure par heure" questions.
- **Before / after**: two periods are overlaid day by day (same weekday under the same tick), with three figures on top (avant, après, écart), the gap between the lines shaded at ink 7%, and a tooltip giving both values and their difference.
- **Mobile** (container under 480px): every other X tick, short axis titles ("°C"), legend and figures stacked, tooltip on tap, plot 220px tall.
- **Accessible chart**: focusable, arrow keys move between points with the tooltip following, visible focus ring; an aria-label built from the summary.
- **The Readable Scale Rule.** Every chart draws its axes and their scales: an axis line on X and on each Y, tick marks with round values (every 2 °C, every 2 mm…), one major tick per day and a minor tick every 6 h on hourly series. Each axis has a title with its unit ("Température (°C)", "Pluie (mm / jour)"); an hourly X title names the time zone. With two Y axes, the right axis line, ticks and title take the colour of its series. The past / forecast switch is named on the plot ("← passé | prévision →"), not only in the legend.

## Do's and Don'ts

### Do:
- **Do** use the tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `border`, `--chart-n`, `shadow-soft`) for every new component.
- **Do** set sources, places, periods and values in JetBrains Mono with tabular numerals.
- **Do** keep amber for selection, source links and forecast marking only.
- **Do** keep all UI copy in French, plain and factual, no emoji.
- **Do** use Newable's own logo files from `public/brand` (owned by Newable, see `public/brand/SOURCE.md`).

### Don't:
- **Don't** use neutral greys or raw Tailwind palette colors (`gray-*`, `amber-500`, `red-200`).
- **Don't** put an eyebrow or kicker label above a heading.
- **Don't** fill buttons, headers or large surfaces with amber.
- **Don't** use black or hard offset shadows.
- **Don't** draw forecast and measured data with the same line treatment.
