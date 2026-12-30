# Direction A "Amber Console" -- design spec for the pages under app/(terminal)

The analytics pages under `app/(analytics)/` have their own styles in
`analytics.css` and do not follow this spec: see "Analytics pages" at the end.

The user picked this direction (2026-07-15). Reference mockup: amber terminal
on cool near-black. Tokens are LIVE in `app/globals.css`; primitives in
`components/ui/terminal.tsx` (Panel, PanelHead, AsOf, TrustPill, Num, Delta, Dot).

## Rules (apply to every page/component under app/(terminal))

1. ONE container: `<Panel>` (flat, 1px border, bg-card, square corners).
   No Card-with-shadow, no rounded-lg, no gradients, no glow.
2. Every panel gets `<PanelHead title asOf stale>` -- microlabel uppercase
   title + "as of HH:MM:SS" stamp. Stale data turns the stamp amber via
   `stale`, NEVER silently green. If a feed timestamp is available, wire it;
   if not, pass the fetch time.
3. Numbers: ALWAYS `font-data` (mono) + `tabular`, right-aligned in tables
   (`<Num>`). Probabilities as .XXX (3 dp) or XX.X%; be consistent per table.
4. Color = meaning ONLY:
   - text-up / text-down for direction (green/red)
   - text-stale (amber) for freshness violations
   - bg-s-model (amber #C9821A) vs bg-s-market (blue #3E9BE0) for
     model-vs-market series in bars/charts -- never decorative color.
   - Accent amber (--primary) only for: active nav, focus ring, key CTAs.
5. Trust tiers use `<TrustPill tier>` (PROVEN / SHADOW / WATCH).
6. Tables: dense (py-1.5 px-3), microlabel column headers, row hover
   bg-surface-2, borders border-border only. Wide tables scroll inside
   their own overflow-x-auto wrapper.
7. Recharts: series colors via hsl(var(--s-model)) / hsl(var(--s-market)),
   grid hsl(var(--border)), 2px lines, no area gradients, emphasized
   endpoint dot where a sparkline has a "now" value.
8. Copy: "calibrated forecast", units only (NEVER $), no ROI/edge claims,
   honest "unavailable" states (never fabricate). ASCII only in source.
9. Keep data-fetch logic untouched unless broken; this is a reskin, not a
   rewrite. <=300 LOC per file.

## Analytics pages (app/(analytics))

1. Page frame: every page root is `--page-max` (1200px) wide with a
   `--page-pad` (16px) gutter, the same line as the site header. One rule in
   `analytics.css` sets it for all roots. A new page uses `className="wrap"`;
   a page sheet sets only its top and bottom padding.
2. Type: one h1 size, `clamp(2rem, 4vw, 2.75rem)`, in the display serif at
   weight 500. Section h2 is 24px serif. Body is 14 to 17px. No text under
   11px; that size is for labels only.
3. Section: `.an-section` with an h2 that asks a question or states a result.
   Running text stays under 72 characters a line (`.an-lede`).
4. Contents list: `.an-toc`, a wrapping row of links near the top.
5. Link card: `.an-cards` (a list) with `.an-card` items: one link, one
   sentence, and `.an-meta` for a count or a date. A row always fills the
   width: from 1000px four cards a row, or three when the list has 3, 5, 6 or
   9; two a row from 600px; one below. The whole card opens the
   link and the focus ring goes round the card. One link per card only.
6. Result panel: `.an-panel`: the finding as an h3, one or two sentences, the
   chart, `.an-note` (axis, unit, limit), `.an-meta` (sample and date), then
   `.an-more` with one link.
7. Chart colours: `--series-1` to `--series-6` from `lib/palette.ts`, set for
   both themes in `analytics.css`. The model is slot 1, the market slot 2; the
   market line is also dashed, so colour is never the only difference. Text
   never wears a series colour.
8. A chart has a title that states its finding, its unit, its sample and a
   text alternative. A figure without a published interval says so.
9. Tables use tabular figures and scroll inside their own box
   (`data-scroll-region`). The column a table exists for stands within the
   first three, so that it shows before any scrolling. No fixed height: a
   table never scrolls in two directions.
10. No page scrolls sideways at 375px. A row that holds a name, a drawing and
    a value puts the drawing on its own line there, under the name and value.
11. First screen: `FigureBand` (`components/analytics/novel/RowPlot.tsx`)
    stands under the h1 on the game-state pages and on /analytics/novel/:
    two to four figures, the weakest result among them, each with its sample
    and the date of its file. Text and notices come after it.
12. Folds: a long tail of rows (`open` on `RowPlot`), file lists and method
    steps stand under a native `details` whose summary says what is inside.
    Results, samples and limits stay in the open.
13. Weights: Plex Mono is loaded in 400 and 500 only. `analytics.css` turns
    off the browser's fake bold (`font-synthesis-weight: none`), so a rule
    that asks for 600 or 700 in mono shows the real 500 face. Use the sans
    face where a figure must be bolder.
14. Shaded cells: neighbouring steps differ in both themes (contrast above
    1.4 in the dark one) and each step's ink has at least 4.5 to 1. The pitch
    grid sets its own dark steps, `--ps-0` to `--ps-4`.
15. A heading, a paragraph or a figure keeps at least 18px from a card or a
    rule above it. The "swipe sideways" hint stands only above a box that
    scrolls.
