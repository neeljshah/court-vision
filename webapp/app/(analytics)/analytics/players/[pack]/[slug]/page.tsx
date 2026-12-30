// app/(analytics)/analytics/players/[pack]/[slug]/page.tsx -- one entity's card.
//
// Reading-Room entity experience (mockups/entity.html): descriptive banner, the
// HTML card numbers (each wearing a Receipt and, when ranked, a PercentileBar),
// the Scout note (one_liner + chips), "what stands out" (three_things), the
// reading note (context_note), a floors box, and cross-links. Server component,
// static export: reads the staged atlas manifest + the precomputed insight
// envelope at build (data-free at runtime). generateStaticParams enumerates
// ALL 1,549 entities across 7 packs (see players/page.tsx report).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comparables } from "@/components/analytics/Comparables";
import { EntityMeasurements } from "@/components/analytics/entities/EntityMeasurements";
import { profileGuide } from "@/components/analytics/entities/packGuides";
import { ProfileStanding } from "@/components/analytics/entities/ProfileStanding";
import { JoinedFindings } from "@/components/analytics/JoinedFindings";
import { Receipt, type ReceiptData } from "@/components/analytics/Receipt";
import { ScoutNote, type ScoutEnvelope } from "@/components/analytics/ScoutNote";
import { ScoutQuestions } from "@/components/analytics/ScoutQuestions";
import { asOfDate } from "@/lib/analytics/format";
import { getMlbPitchAtlasCohorts } from "@/lib/analytics/atlasResearchCohorts";
import { entityMeasurements, summarizeAvailableMeasurements } from "@/lib/analytics/entityMeasurements";
import { THREE_POINT_RANK_NOTE } from "@/lib/analytics/nbaThreePoint";
import { nbaSimilarityWithoutThrees } from "@/lib/analytics/nbaSimilarity";
import { entityObservationContext } from "@/lib/analytics/entityObservationContext";
import { packComparables, packJoins, packPercentiles } from "@/lib/analytics/showcaseData";
import { entityMeta } from "@/lib/seo/families";
import "../../players.css";

type KN = Record<string, unknown>;
type Entry = { entity: string; card_path: string; key_numbers: KN; floors?: string; as_of?: string; card_type?: string };
type Manifest = { descriptive_only?: boolean; entries: Entry[] };
type Insight = {
  slug: string; display_name: string; one_liner: string;
  three_things?: string[]; context_note?: string;
  cited?: Array<{ path: string; field?: string; value: unknown }>; as_of?: string;
};

type Pack = { slug: string; manifest: string; label: string; sport: string; noun: string; related: string[] };
const PACKS: Pack[] = [
  { slug: "nba_players", manifest: "atlas_nba_manifest.json", label: "NBA players", sport: "NBA", noun: "measured per-36 rates", related: ["player_metric_landscape", "nba_consistency_profiles", "aging_curve_lite"] },
  { slug: "nba_teams", manifest: "atlas_nba_teams_manifest.json", label: "NBA teams", sport: "NBA", noun: "measured team rates", related: ["home_away_anatomy", "blowout_dynamics", "on_off_showcase"] },
  { slug: "mlb_batters", manifest: "atlas_mlb_batters_manifest.json", label: "MLB batters", sport: "MLB", noun: "measured plate-discipline and contact rates", related: ["statcast_showcase", "mlb_velo_bands"] },
  { slug: "mlb_pitch", manifest: "atlas_mlb_pitch_manifest.json", label: "MLB pitch types", sport: "MLB", noun: "measured pitch-level distributions", related: ["pitch_sequencing", "mlb_count_leverage"] },
  { slug: "soccer", manifest: "atlas_soccer_manifest.json", label: "Soccer teams", sport: "Soccer", noun: "measured trailing-match rates", related: ["soccer_form_stability", "soccer_calibration_pack"] },
  { slug: "tennis", manifest: "atlas_tennis_manifest.json", label: "Tennis players", sport: "Tennis", noun: "measured surface win rates", related: ["tennis_surface_transfer", "tennis_showcase"] },
  { slug: "calibration", manifest: "atlas_calibration_manifest.json", label: "Calibration checkpoints", sport: "Cross-sport", noun: "measured calibration checkpoints", related: ["state_conditioned_calibration", "calibration_over_time"] },
];

const SHOWCASE = join(process.cwd(), "public", "data", "showcase");
const INSIGHTS = join(process.cwd(), "public", "data", "insights", "entities");

function base(p: string): string {
  return (p.split(/[\\/]/).pop() || p).replace(/\.[a-z0-9]+$/i, "");
}
function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
// Deterministic (slug, entry) pairs. Slug = card_path basename (matches the 60
// insight slugs 1:1); the one dup in 1,549 (mlb_pitch KC) falls back to slugify.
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
function readInsight(pack: string, slug: string): Insight | null {
  try { return JSON.parse(readFileSync(join(INSIGHTS, pack, `${slug}.json`), "utf-8")) as Insight; }
  catch { return null; }
}
// Module titles come from the manifest Browse uses. Read once per build; Title-Case
// fallback if an id is missing there.
let _modTitles: Record<string, string> | null = null;
function moduleTitle(id: string): string {
  if (!_modTitles) {
    try {
      const man = JSON.parse(readFileSync(join(SHOWCASE, "site_manifest.json"), "utf-8")) as { modules?: Array<{ id: string; title: string }> };
      _modTitles = Object.fromEntries((man.modules || []).map((m) => [m.id, m.title]));
    } catch { _modTitles = {}; }
  }
  return _modTitles[id] || id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
// Only surface Scout pills whose answer actually lives in the committed corpus.
// The corpus entry's source_artifact IS this entity's insight file, so match on
// it, keep the answerable (status ok) ones, and use their VERBATIM question -- so
// each pill phrase-resolves in the router instead of dead-ending in "No verified
// answer". Mirrors m/[id]/page.tsx corpusQuestions; the old name-templated pills
// ("How does {name} profile in {sport}?") matched no phrasing and fell to the
// closest-cite fallback. No hit (the ~1,489 thin cards) -> no pills (honest).
function corpusQuestions(pack: string, slug: string): string[] {
  let entries: Array<{ q: string; a?: { source_artifact?: string; status?: string } }> = [];
  try {
    entries = (JSON.parse(readFileSync(join(process.cwd(), "public", "data", "ask", "corpus.json"), "utf-8")) as { entries?: typeof entries }).entries || [];
  } catch { return []; }
  const needle = `/entities/${pack}/${slug}.`;
  const hits = entries.filter(
    (e) => e.a?.status === "ok" && (e.a?.source_artifact || "").replace(/\\/g, "/").includes(needle)
  );
  return Array.from(new Set(hits.map((e) => e.q))).slice(0, 3);
}

function fmt(v: unknown): string {
  if (v === null || v === undefined) return "--";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(parseFloat(v.toFixed(3)));
  return String(v);
}
function nameFor(entry: Pick<Entry, "entity" | "key_numbers">): string {
  const full = entry.key_numbers.team_full_name;
  if (typeof full === "string" && full) return full;
  return entry.entity.replace(/^(pitch_type|team):/, "$1 ").replace(/_/g, " ");
}
function displayFor(pack: Pack, entry?: Entry) {
  if (pack.slug === "calibration" && entry?.card_type === "prob_band")
    return { label: "Probability-band calibration", noun: "measured probability-band outcomes", anchor: "calibration-probability-bands" };
  if (pack.slug === "mlb_pitch" && entry) {
    const cohort = getMlbPitchAtlasCohorts([entry]).find((item) => item.entries.length);
    if (cohort && cohort.id !== "mlb-pitch-type-atlas-measurements")
      return { label: cohort.title, noun: `measured pitch data for ${cohort.noun}`, anchor: cohort.id };
  }
  return { label: pack.label, noun: pack.noun, anchor: pack.slug };
}

export function generateStaticParams() {
  const out: Array<{ pack: string; slug: string }> = [];
  for (const p of PACKS) {
    const m = readManifest(p);
    if (!m) continue;
    for (const { slug } of withSlugs(m.entries)) out.push({ pack: p.slug, slug });
  }
  return out;
}

export function generateMetadata({ params }: { params: { pack: string; slug: string } }) {
  const pack = PACKS.find((p) => p.slug === params.pack);
  const m = pack && readManifest(pack);
  const hit = m && withSlugs(m.entries).find((x) => x.slug === params.slug);
  const insight = readInsight(params.pack, params.slug);
  const name = insight?.display_name || (hit && nameFor(hit.entry)) || "Entity";
  if (!pack) return { title: "Entity", description: "Descriptive reference card: measured historical rates, not a prediction." };
  return entityMeta({ pack: params.pack, slug: params.slug, name, packLabel: displayFor(pack, hit?.entry).label, sport: pack.sport,
    asOf: asOfDate(insight?.as_of || hit?.entry.as_of) || null });
}

const REPO = "webapp/public/data/showcase";
const box = { background: "var(--paper-raised)", border: "1px solid var(--rule)", borderRadius: 10, padding: 18, boxShadow: "var(--shadow-card)", marginBottom: 20 } as const;

export default function EntityPage({ params }: { params: { pack: string; slug: string } }) {
  const pack = PACKS.find((p) => p.slug === params.pack);
  if (!pack) notFound();
  const manifest = readManifest(pack);
  const profiles = manifest ? withSlugs(manifest.entries) : [];
  const hit = profiles.find((x) => x.slug === params.slug);
  if (!manifest || !hit) notFound();
  const entry = hit.entry;
  const display = displayFor(pack, entry);
  const insight = readInsight(params.pack, params.slug);
  const name = insight?.display_name || nameFor(entry);
  // Machine timestamps (tennis cards carry ISO "2026-07-19T03:41:37...+00:00")
  // collapse to a clean date; descriptive labels pass through.
  const asOf = asOfDate(insight?.as_of || entry.as_of) || null;
  const observationContext = entityObservationContext(params.pack, entry);
  const pctPack = packPercentiles(params.pack);
  const measurements = entityMeasurements(params.pack, entry, params.slug, pctPack, manifest.entries);
  const storedPopulation = params.pack === "soccer"
    ? "Stored percentiles rank measured rows in the published soccer pack. The pack spans six divisions without team league or match dates, so like-for-like comparisons are unverified."
    : params.pack === "nba_players"
      ? `Stored percentiles rank values in this snapshot. ${THREE_POINT_RANK_NOTE}`
      : "Stored percentiles rank measured rows in this published pack.";
  const pitchRanks = params.pack === "mlb_pitch";
  const rankContext = pitchRanks
    ? `Percentiles are calculated within the ${measurements.cohort} group using each field's measured values. The rank is the percentage at or below this profile's value, including all ties.`
    : `${storedPopulation} The rank is the percentage below this profile's value plus half the percentage tied with it, rounded to a whole number.`;
  const rankSource = pitchRanks ? pack.manifest : "entity_percentiles.json";
  // entity_joins.json: only nba_teams/nba_players carry any; 137 of 482 player cards legitimately have none.
  const joinPack = packJoins(params.pack);
  const joinItems = joinPack?.entities[params.slug]?.items || [];
  // Comparables: mlb_pitch/tennis/calibration carry no pack here by design (too few shared fields).
  const cmpPack = packComparables(params.pack);
  const withoutThrees = params.pack === "nba_players" && cmpPack
    ? nbaSimilarityWithoutThrees(profiles, cmpPack, params.slug) : null;

  // The receipt popover header names WHAT this number cites (the field path), like
  // m/[id]/page.tsx does -- not the verdict token, which the dot + verdict already
  // encode. Verdict stays descriptive_only (the dot color). c.field is optional; the
  // Receipt omits the header cleanly when it is absent.
  const chips: ReceiptData[] = (insight?.cited || []).slice(0, 4).map((c) => ({
    value: fmt(c.value), label: c.field, sourceArtifact: c.path,
    asOf: asOf || undefined, verdict: "descriptive_only",
  }));
  // Written Scout notes cover 182 marquee cards of 1,549. For the rest, say what
  // this card DOES have (its own measured cells, its receipts, the pack's sample
  // floors) instead of the bare "no verified read" negative. Status stays no_data
  // -- the neutral glyph is the honest signal that no note was written here.
  const uncovered = summarizeAvailableMeasurements(measurements) +
    (entry.floors ? " Sample notes appear below." : "");
  const envelope: ScoutEnvelope = insight
    ? { status: "descriptive_only", prose: insight.one_liner, chips }
    : { status: "no_data", prose: uncovered };

  // Draw the Scout pills from real corpus hits for this entity (verbatim questions
  // that phrase-resolve), never templated strings that dead-end. Empty for the thin
  // cards -> ScoutQuestions renders nothing.
  const questions = corpusQuestions(params.pack, params.slug);
  const guide = profileGuide(params.pack, manifest.entries, entry);

  return (
    <div className="wrap" style={{ paddingBottom: 8 }}>
      <nav aria-label="Profile" style={{ fontSize: 13, color: "var(--ink-3)", padding: "22px 0 6px" }}>
        <Link href="/analytics/players" style={{ color: "var(--ink-3)" }}>Players and teams</Link>
        {" \u203A "}
        <Link href={`/analytics/players#${display.anchor}`} style={{ color: "var(--ink-3)" }}>{display.label}</Link>
        {" \u203A "}<span style={{ color: "var(--ink-2)" }}>{name}</span>
        {" · "}<Link href="/analytics/" style={{ color: "var(--ink-3)" }}>Analytics by question</Link>{" · "}<Link href="/methodology/" style={{ color: "var(--ink-3)" }}>Methodology</Link>
      </nav>

      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--paper-tint)", border: "1px solid var(--rule-strong)", borderRadius: 8, padding: "8px 14px", fontSize: 13, color: "var(--ink-2)", margin: "8px 0 26px" }}>
        <span className="dot d-desc" style={{ width: 8, height: 8 }} />
        Descriptive only &mdash; these are {display.noun}, not projections.
      </div>

      <header style={{ borderBottom: "1px solid var(--rule-strong)", paddingBottom: 22, marginBottom: 30 }}>
        <div className="overline">{display.label} &middot; {pack.sport}{asOf ? ` \u00B7 as of ${asOf}` : ""}</div>
        <h1 className="serif" style={{ fontWeight: 500, fontSize: "clamp(2.4rem,5vw,3.4rem)", lineHeight: 1.05, letterSpacing: "-.02em", marginTop: 4 }}>{name}</h1>
        <div style={{ color: "var(--ink-2)", marginTop: 6, fontSize: 15 }}>Historical measurements from this snapshot.</div>
        {observationContext ? <p className="mono" style={{ color: "var(--ink-3)", marginTop: 8, fontSize: 12 }}>{observationContext}</p> : null}
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 40, alignItems: "flex-start" }}>
        <div style={{ flex: "3 1 440px", minWidth: 0 }}>
          <EntityMeasurements measurements={measurements} sourceArtifact={`${REPO}/${pack.manifest}`} asOf={params.pack === "mlb_pitch" ? entry.as_of : asOf || undefined} />
          {measurements.scalars.some((item) => typeof item.percentile === "number") ? <div style={{ marginTop: 10, fontSize: 13, color: "var(--ink-3)" }}>
            {rankContext} Higher ranks do not imply better performance. <Receipt sourceArtifact={`${REPO}/${rankSource}`}
              asOf={pitchRanks ? asOf || undefined : pctPack?.generatedAt} dateKind={pitchRanks ? "source" : "snapshot"} verdict="descriptive_only" label="percentile ranks" />
          </div> : null}
          <ScoutNote envelope={envelope} label={insight ? undefined : "Available measurements"} />
          {insight?.three_things?.length ? (
            <section style={{ marginTop: 28 }}>
              <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 10 }}>What stands out</h2>
              <ul style={{ margin: 0, paddingLeft: 20, color: "var(--ink-2)", fontSize: 16, lineHeight: 1.6 }}>
                {insight.three_things.map((t, i) => <li key={i} style={{ marginBottom: 6 }}>{t}</li>)}
              </ul>
            </section>
          ) : null}
          {insight?.context_note ? (
            <section style={{ marginTop: 24, background: "var(--paper-tint)", borderRadius: 10, padding: "16px 18px" }}>
              <div className="overline" style={{ marginBottom: 6 }}>Reading note</div>
              <p style={{ margin: 0, color: "var(--ink-2)", fontSize: 14.5, lineHeight: 1.6 }}>{insight.context_note}</p>
            </section>
          ) : null}

          <ProfileStanding pack={params.pack} slug={params.slug} name={name} guide={guide} profiles={profiles} nameFor={nameFor} />
          {joinItems.length && joinPack ? <JoinedFindings
            pack={params.pack} items={joinItems} coverage={joinPack.coverage} profile={entry}
            profilesWithFindings={params.pack === "nba_players"
              ? Object.values(joinPack.entities).filter(profile => profile.items.length > 0).length
              : undefined}
          /> : null}
        </div>

        <aside style={{ flex: "1 1 240px" }}>
          {cmpPack?.entities[params.slug] ? <Comparables pack={params.pack} fieldsUsed={cmpPack.fields_used} generatedAt={cmpPack.generatedAt} withoutThrees={withoutThrees}
            similar={cmpPack.entities[params.slug].similar} antipode={cmpPack.entities[params.slug].antipode} /> : null}
          {entry.floors ? (
            <div style={box}>
              <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 10 }}>What the card measures</h2>
              {guide ? <p style={{ fontSize: 14, color: "var(--ink-2)", lineHeight: 1.55, marginBottom: 10 }}>{guide.measures} <strong>Smallest sample:</strong> {guide.floor}</p> : null}
              <div className="mono" style={{ fontSize: 12, color: "var(--ink-3)", lineHeight: 1.55, wordBreak: "break-word" }}>Rule in the source file: {entry.floors}</div>
            </div>
          ) : null}
          <div style={box}>
            {/* pack.related is one fixed list for the whole pack, not placement of this entity. */}
            <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 8 }}>Related analytics</h2>
            {pack.related.map((id) => (
              <Link key={id} href={`/analytics/m/${id}`} style={{ display: "block", padding: "9px 0", borderBottom: "1px solid var(--rule)", fontSize: 14 }}>
                {moduleTitle(id)}
              </Link>
            ))}
            <Link href={`/analytics/players#${display.anchor}`} style={{ display: "block", padding: "9px 0", fontSize: 14 }}>
              All {display.label} &rarr;
            </Link>
          </div>
        </aside>
      </div>

      <ScoutQuestions questions={questions} heading={`Ask Scout about ${name}`} />
    </div>
  );
}
