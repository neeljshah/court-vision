// app/(analytics)/analytics/players/page.tsx -- the Entities atlas index.
//
// Reading-Room browse surface for the 1,549 descriptive cards across 7 packs.
// Top: a marquee of the 60 insight-backed entities (each has a precomputed Scout
// read). Behind it: the full pack tables (every entry, all scalar key_numbers),
// grouped by pack, each row linking to its entity card. Server component, static
// export -- reads the staged manifests + insight envelopes at build. No live data.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import "./players.css";
import { atlasFieldDefinition } from "@/lib/analytics/atlasFieldDefinitions";
import { CALIBRATION_ROWS_NOTE, SOCCER_WINDOW_NOTE } from "@/lib/analytics/entityObservationContext";
import { getMlbPitchAtlasCohorts } from "@/lib/analytics/atlasResearchCohorts";
import { getEntityMeasurementSchema } from "@/lib/analytics/entityMeasurementSchemas";
import { asOfDate } from "@/lib/analytics/format";
import { CalibrationTableSection, type CalibrationEntry } from "@/components/analytics/entities/CalibrationTableSection";
import { AtlasRows, NoteCards } from "@/components/analytics/entities/AtlasRows";
import { PackLeaders } from "@/components/analytics/entities/PackLeaders";
import { PackGuide } from "@/components/analytics/entities/PackGuide";
import { calibrationGuide, packGuide, sampleDate, sampleLine } from "@/components/analytics/entities/packGuides";
import { PackSectionHeading } from "@/components/analytics/entities/PackSectionHeading";
import { EntityFilter } from "@/components/analytics/EntityFilter";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

type KN = Record<string, unknown>;
type Entry = CalibrationEntry & { floors?: string };
type Manifest = { generated_at?: string; n_entries?: number; entries: Entry[] };
type Insight = {
  pack: string; slug: string; display_name: string; one_liner: string;
  cited?: Array<{ field?: string; value: unknown }>; as_of?: string;
};

type Pack = { slug: string; manifest: string; label: string; sport: string };
const PACKS: Pack[] = [
  { slug: "nba_players", manifest: "atlas_nba_manifest.json", label: "NBA players", sport: "NBA" },
  { slug: "nba_teams", manifest: "atlas_nba_teams_manifest.json", label: "NBA teams", sport: "NBA" },
  { slug: "mlb_batters", manifest: "atlas_mlb_batters_manifest.json", label: "MLB batters", sport: "MLB" },
  { slug: "mlb_pitch", manifest: "atlas_mlb_pitch_manifest.json", label: "MLB pitch types", sport: "MLB" },
  { slug: "soccer", manifest: "atlas_soccer_manifest.json", label: "Soccer teams", sport: "Soccer" },
  { slug: "tennis", manifest: "atlas_tennis_manifest.json", label: "Tennis players", sport: "Tennis" },
  { slug: "calibration", manifest: "atlas_calibration_manifest.json", label: "Calibration checkpoints", sport: "Cross-sport" },
];
const SPORT_COLOR: Record<string, string> = { NBA: "#1D5C7A", MLB: "#1E6B45", Soccer: "#6A5A8C", Tennis: "#C6852B", "Cross-sport": "#8A8078" };

const SHOWCASE = join(process.cwd(), "public", "data", "showcase");
const INSIGHTS = join(process.cwd(), "public", "data", "insights", "entities");

function base(p: string): string { return (p.split(/[\\/]/).pop() || p).replace(/\.[a-z0-9]+$/i, ""); }
function slugify(s: string): string { return s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }
function withSlugs(entries: Entry[]): Array<{ slug: string; entry: Entry }> {
  const seen = new Set<string>();
  return entries.map((entry) => {
    let s = base(entry.card_path);
    if (seen.has(s)) s = slugify(entry.entity);
    seen.add(s);
    return { slug: s, entry };
  });
}
function readManifest(pack: Pack): Manifest | null {
  try { return JSON.parse(readFileSync(join(SHOWCASE, pack.manifest), "utf-8")) as Manifest; }
  catch { return null; }
}
function readInsights(pack: string): Insight[] {
  let files: string[] = [];
  try { files = readdirSync(join(INSIGHTS, pack)); } catch { return []; }
  const out: Insight[] = [];
  for (const f of files) {
    if (!f.endsWith(".json")) continue;
    try { out.push(JSON.parse(readFileSync(join(INSIGHTS, pack, f), "utf-8")) as Insight); } catch { /* skip */ }
  }
  return out;
}
function fmt(v: unknown): string {
  if (v === null || v === undefined) return "--";
  if (typeof v === "boolean") return v ? "yes" : "no";
  // A nonzero value that three decimals would print as 0 keeps its sign and size.
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(parseFloat(v.toFixed(3)) || parseFloat(v.toPrecision(2)));
  return String(v);
}
// Pad integer-valued pct/per36 cells to one decimal so a whole number does not
// read as a typo beside its 1-decimal siblings. Lossless: fractional values keep
// their own precision (never rounded).
// Shares print as percentages and gaps between shares as percentage points, as on the profile pages.
function fmtCell(pack: string, k: string, v: unknown): string {
  const { unit, decimals, isDifference } = atlasFieldDefinition(pack, k);
  if (typeof v === "number" && unit === "fraction-as-percent") {
    const share = v * 100;
    return isDifference ? `${parseFloat(share.toFixed(decimals)) || parseFloat(share.toPrecision(1))} pp` : `${share.toFixed(decimals)}%`;
  }
  if (typeof v === "number" && Number.isInteger(v) && /pct|per36/i.test(k)) return v.toFixed(1);
  return fmt(v);
}
function label(k: string): string {
  return k.replace(/^career_/, "").replace(/_/g, " ")
    .replace(/\bpct\b/g, "%").replace(/per36/g, "/36")
    .replace(/\bfg3\b/g, "3P").replace(/\bfg\b/g, "FG").replace(/\bft\b/g, "FT")
    .replace(/\bpts\b/g, "PTS").replace(/\breb\b/g, "REB").replace(/\bast\b/g, "AST").trim();
}
function nameFor(entry: Pick<Entry, "entity" | "key_numbers">): string {
  const full = entry.key_numbers.team_full_name;
  if (typeof full === "string" && full) return full;
  return entry.entity.replace(/^(pitch_type|team):/, "$1 ").replace(/_/g, " ");
}
// table columns: rank every scalar key_number by fill rate across the WHOLE pack,
// then take the six densest (dropping any column >50% blank). Trusting entries[0]'s
// keys surfaced columns that were mostly "--" -- packs are heterogeneous/sparse
// (tennis surface splits, MLB velo p50/p90, calibration's alternate schemas), so a
// column present on row 0 could be null on three-quarters of the pack and read as
// broken. Fill-rate ranking keeps only columns that actually carry data.
// Three packs name their columns: the players' shooting rates, the clubs' clean sheets and the batters'
// contact numbers and sample came after the sixth place, so the table left them out.
const COLUMNS: Record<string, string[]> = {
  nba_players: ["career_games", "career_minutes", "career_pts_per36", "career_reb_per36", "career_ast_per36", "career_fg_pct", "career_fg3_pct", "career_ft_pct", "seasons_played"],
  soccer: ["ppg_l10", "winrate_l10", "gf_l10", "ga_l10", "gd_l10", "clean_sheet_rate_l10", "clean_sheet_rate_season"],
  mlb_batters: ["pitches_faced", "n_batted_balls", "avg_exit_velo", "exit_velo_p90", "avg_estimated_woba_on_contact", "bats", "top_pitch_type_seen", "top_pitch_type_seen_pct"],
};
function colKeys(pack: string, entries: Entry[]): string[] {
  if (COLUMNS[pack]) return COLUMNS[pack];
  const isScalar = (v: unknown) => typeof v === "number" || typeof v === "string" || typeof v === "boolean";
  const filled = new Map<string, number>(); // key -> count of non-null scalar cells
  const order: string[] = []; // first-seen order (stable tiebreak for equal fill)
  for (const e of entries) {
    for (const [k, v] of Object.entries(e.key_numbers || {})) {
      if (/_id$/.test(k) || k === "team_full_name") continue;
      if (!filled.has(k)) { filled.set(k, 0); order.push(k); }
      if (v != null && isScalar(v)) filled.set(k, (filled.get(k) ?? 0) + 1);
    }
  }
  const n = entries.length || 1;
  const fillOf = (k: string) => filled.get(k) ?? 0;
  const ranked = order.sort((a, b) => fillOf(b) - fillOf(a));
  const kept = ranked.filter((k) => fillOf(k) / n >= 0.5).slice(0, 6);
  return kept.length ? kept : ranked.slice(0, 6); // fall back if a pack has no dense column
}
// The large number on a card is the first cited value that is a number AND belongs to this profile.
// A cite can also be a name (top_contributor) or the size of the whole file (n_entries).
function heroStat(pack: string, ins: Insight): { value: string; label: string } | null {
  for (const { field = "", value } of ins.cited || []) {
    const [key, part] = (field.split(".key_numbers.")[1] || "").split(".");
    if (!key || typeof value !== "number") continue;
    const { unit, decimals, isDifference, label: name } = atlasFieldDefinition(pack, key);
    const shown = part ? `${fmt(value)}%` // a share inside count_leverage_pct
      : unit === "percent-already" ? `${value.toFixed(decimals)}%`
      : unit === "fraction-as-percent" ? `${(value * 100).toFixed(1)}${isDifference ? " pp" : "%"}`
      : unit === "mph" ? `${value.toFixed(1)} mph`
      : unit === "count" || unit === "games" || unit === "minutes" ? value.toLocaleString("en-US", { maximumFractionDigits: 0 }) : fmt(value);
    return { value: shown, label: part ? `share thrown with the ${label(part)}` : name.replace(/, corpus seasons$/, "") };
  }
  return null;
}

const CALIBRATION_SECTIONS = [
  { cardType: "time_checkpoint", title: "Calibration checkpoints", id: "calibration" },
  { cardType: "prob_band", title: "Probability-band calibration", id: "calibration-probability-bands" },
] as const;

function sportLabel(sport: string | undefined): string {
  return sport === "soccer_intl" ? "Soccer international" : (sport || "Cross-sport").toUpperCase();
}

export const metadata: Metadata = pageMeta("/analytics/players/", {
  title: "Player, team, pitch and calibration profiles",
  description: "Browse historical player and team statistics, MLB pitch types and calibration checkpoints. See which observations qualified.",
});

function AtlasTableSection({ pack, entries, heading, id, routeEntries = entries }: { pack: Pack; entries: Entry[]; heading: string; id: string; routeEntries?: Entry[] }) {
  const keys = colKeys(pack.slug, entries);
  const rows = withSlugs(routeEntries).filter(({ entry }) => entries.includes(entry))
    .map(({ slug, entry }) => [slug, nameFor(entry), ...keys.map((key) => fmtCell(pack.slug, key, entry.key_numbers[key]))]);
  const guide = packGuide(pack.slug, entries);
  const fields = getEntityMeasurementSchema(pack.slug, entries[0]).fields;
  const fieldDefinitions = fields.map((key) => atlasFieldDefinition(pack.slug, key).label).join("; ");
  const asOf = asOfDate(entries[0]?.as_of);
  return <section id={id} data-pack={pack.slug} className="pl-anchor pl-fsec" style={{ marginTop: 44 }}>
    <PackSectionHeading heading={heading} color={SPORT_COLOR[pack.sport]} count={entries.length} asOf={asOf} manifest={pack.manifest} />
    {guide && <PackGuide guide={guide} />}
    <PackLeaders pack={pack.slug} profiles={withSlugs(routeEntries)} nameFor={nameFor} />
    {pack.slug === "soccer" && <p style={{ color: "var(--ink-2)", fontSize: 13, marginBottom: 8 }}>{SOCCER_WINDOW_NOTE}</p>}
    <p style={{ color: "var(--ink-3)", fontSize: 12, marginBottom: 14 }}>Published fields: {fieldDefinitions}.{rows.length > 20 && ` The ${rows.length.toLocaleString("en-US")} rows scroll inside the table; the column names stay in view.`}</p>
    <div className="pl-tblwrap" role="region" tabIndex={0} aria-label={`${heading} table (scrolls sideways)`} data-scroll-region><table className="pl-tbl"><thead><tr><th scope="col">Name</th>{keys.map((key) => <th key={key} scope="col">{atlasFieldDefinition(pack.slug, key).label.replace(/, corpus seasons$/, "")}</th>)}</tr></thead>
      <AtlasRows pack={pack.slug} rows={rows} />
    </table></div>
  </section>;
}

export default function EntitiesIndexPage() {
  const packs = PACKS.map((p) => ({ pack: p, manifest: readManifest(p), insights: readInsights(p.slug) }));
  const totalCards = packs.reduce((n, x) => n + (x.manifest?.entries.length || 0), 0);
  const notes = packs.map(({ pack, manifest, insights }) => {
    const entries = new Map(withSlugs(manifest?.entries || []).map(({ slug, entry }) => [slug, entry]));
    return { pack, cards: insights.map((ins) => {
      const hero = heroStat(pack.slug, ins), entry = entries.get(ins.slug);
      if (!entry) throw new Error(`note ${pack.slug}/${ins.slug} has no manifest entry`);
      return [ins.slug, ins.display_name, ins.one_liner, hero?.value || "", hero?.label || "", sampleLine(pack.slug, entry), sampleDate(pack.slug, entry)];
    }) };
  }).filter(({ cards }) => cards.length);
  const noteCount = notes.reduce((n, { cards }) => n + cards.length, 0);

  return (
    <div className="wrap" style={{ paddingBottom: 8 }}>
      <header style={{ padding: "34px 0 20px", borderBottom: "1px solid var(--rule-strong)", marginBottom: 30 }}>
        <div className="overline">The atlas</div>
        <h1 className="serif" style={{ fontWeight: 500, fontSize: "clamp(2.4rem,5vw,3.4rem)", lineHeight: 1.05, letterSpacing: "-.02em", margin: "6px 0 10px" }}>Players and teams</h1>
        <p style={{ maxWidth: 680, color: "var(--ink-2)", fontSize: 18, lineHeight: 1.6 }}>
          {totalCards.toLocaleString()} descriptive cards across {new Set(PACKS.map((p) => p.sport)).size - 1} sports.
          They show what already happened (per-36 rates, surface splits, pitch mixes) and predict nothing; each states its
          minimum sample. {noteCount} have a short written note, shown first. The full tables follow, and each opens
          with what it measures, the smallest sample let in and one worked example. Five also list their highest profiles.
        </p>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--paper-tint)", border: "1px solid var(--rule-strong)", borderRadius: 8, padding: "8px 14px", fontSize: 13, color: "var(--ink-2)", marginTop: 16 }}>
          <span className="dot d-desc" style={{ width: 8, height: 8 }} /> Descriptive only &mdash; published rates and stated sample floors.
        </div>
        <p style={{ color: "var(--ink-3)", fontSize: 13, marginTop: 12 }}>Each table lists its as-of date and stamps the pack manifest it is read from; each card links its source artifact. <Link href="/analytics/">Analytics by question</Link> &middot; <Link href="/methodology/">Methodology</Link></p>
      </header>

      <EntityFilter packs={packs.flatMap(({ pack, manifest }) => manifest?.entries.length ? [{
        id: pack.slug,
        label: pack.slug === "mlb_pitch" ? "MLB pitch atlas cards" : pack.slug === "calibration" ? "Calibration" : pack.label,
        count: manifest.entries.length,
      }] : [])} />

      <section aria-label="Profiles with accompanying analysis" className="pl-fsec" style={{ marginBottom: 8, marginTop: 20 }}>
        <h2 className="serif" style={{ fontWeight: 500, fontSize: 28, marginBottom: 4 }}>Profiles with accompanying analysis</h2>
        <p style={{ color: "var(--ink-3)", fontSize: 14, marginBottom: 18 }}>{noteCount} cards with a written note. Each shows its sample and a date: the last game date in the source for NBA and MLB, the day the numbers were calculated for the others. The rows scroll sideways, or open a group with its box.</p>
        {notes.map(({ pack, cards }) => <section key={pack.slug} className="pl-fsec pl-notes">
          <h3><span aria-hidden style={{ background: SPORT_COLOR[pack.sport] }} />{pack.label}: {cards.length} {cards.length === 1 ? "note" : "notes"}</h3>
          {cards.length > 3 && <label className="pl-all"><input type="checkbox" /> Show all {cards.length} at once</label>}
          <NoteCards pack={pack.slug} cards={cards} />
        </section>)}
      </section>

      {packs.map(({ pack, manifest }) => {
        if (!manifest || manifest.entries.length === 0) return null;
        if (pack.slug === "calibration") return CALIBRATION_SECTIONS.map(({ cardType, title, id }) => {
          const bySport = new Map<string, Entry[]>();
          for (const entry of manifest.entries.filter((item) => item.card_type === cardType)) {
            const sport = entry.sport || "cross_sport";
            bySport.set(sport, [...(bySport.get(sport) || []), entry]);
          }
          const count = Array.from(bySport.values()).reduce((total, entries) => total + entries.length, 0);
          const asOf = asOfDate(manifest.entries.find((item) => item.card_type === cardType)?.as_of);
          return <section key={cardType} className="pl-fsec" aria-labelledby={`${id}-heading`} style={{ marginTop: 44 }}>
            <PackSectionHeading heading={title} headingId={`${id}-heading`} color={SPORT_COLOR[pack.sport]} count={count} asOf={asOf} manifest={pack.manifest} />
            <PackGuide guide={calibrationGuide(cardType, manifest.entries.filter((item) => item.card_type === cardType))} />
            <p style={{ color: "var(--ink-2)", fontSize: 13, marginBottom: 8 }}>{CALIBRATION_ROWS_NOTE}</p>
            {Array.from(bySport.entries()).map(([sport, entries], index) => <CalibrationTableSection key={sport} entries={entries} heading={sportLabel(sport)} id={index === 0 ? id : `${id}-${sport}`} />)}
          </section>;
        });
        if (pack.slug !== "mlb_pitch") return <AtlasTableSection key={pack.slug} pack={pack} entries={manifest.entries} heading={pack.label} id={pack.slug} />;
        return getMlbPitchAtlasCohorts(manifest.entries).map((cohort, index) => (
          <AtlasTableSection key={cohort.id} pack={pack} entries={cohort.entries} routeEntries={manifest.entries} heading={cohort.title} id={index === 0 ? pack.slug : cohort.id} />
        ));
      })}
    </div>
  );
}
