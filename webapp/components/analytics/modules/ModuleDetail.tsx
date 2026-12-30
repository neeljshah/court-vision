import Link from "next/link";
import { Figure } from "@/components/analytics/charts/Figure";
import { RelatedReading } from "@/components/analytics/RelatedReading";
import { ScoutNote, type ScoutEnvelope } from "@/components/analytics/ScoutNote";
import { artifactDate, artifactUrl, provenanceDate } from "@/lib/analytics/artifactProvenance";
import { classifyModuleEvidence } from "@/lib/analytics/moduleEvidence";
import { getPublishedChartPresentation } from "@/lib/analytics/publishedChartPresentation";
import { noticesForModules } from "@/lib/analytics/dataIntegrity";
import type { Cite, Insight, Mod, Out } from "@/app/(analytics)/analytics/m/[id]/page";
import { DataIntegrityNotice } from "@/components/analytics/DataIntegrityNotice";
import { ModuleChart } from "./ModuleChart";
import { ModuleEvidence } from "./ModuleEvidence";
import { ModuleReadingGuide } from "./ModuleReadingGuide";
import { SourceRows, sourceLimits, sourceTables } from "./SourceRows";
import { getTimingModuleEvidence } from "@/lib/analytics/timingModuleEvidence";
import { TimingModulePanel, TimingModuleReceipts } from "./TimingModulePanel";

// These have a picture file too, but its labels are the file's raw names and shrink on a phone (one file is withheld), so the drawn chart stands beside it.
const DRAWN_BESIDE_IMAGE = new Set(["xsport_structure", "dossier_completeness", "schedule_density", "micro_absorption"]);
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const sentinel = /^(not_buildable|not_available|not_testable|unavailable|no_data)$/i;
const fact = (value: unknown) => value != null && (Array.isArray(value) ? value.length > 0 : typeof value !== "string" || (!!value.trim() && !sentinel.test(value.trim())));
const text = (value: unknown) => value == null ? "" : typeof value === "number" && !Number.isInteger(value) ? String(Number(value.toPrecision(6))) : String(value);
const name = (path?: string) => path?.split(/[\\/]/).pop() || "";
type FigureData = { caption?: string; headers: string[]; rows: Array<Record<string, unknown>> };

function fallbackData(out: Out, moduleId: string): FigureData {
  if (moduleId === "novel_schedule_fatigue_tax") {
    const results = (Array.isArray(out.results) ? out.results : []).filter(row => row && typeof row === "object" && !Array.isArray(row)) as Array<Record<string, unknown>>;
    return { caption: `All ${results.length} team-seasons`, headers: ["team", "season", "b2b_games", "b2b_freq"], rows: results };
  }
  const teams = out.teams;
  const league = out.league_mean_reversion;
  if (Array.isArray(teams) && teams.length && teams.every(team => team?.masked_below_floor === true) && league && typeof league === "object" && !Array.isArray(league)) {
    // Every team is below its published floor, so only the league-level row is shown.
    const labels = { n_team_games: "Team-games", slope_2h_on_half: "Second-half margin per point of halftime margin (slope)", mean_2h_margin_when_led_at_half: "Mean second-half margin when leading at half", mean_2h_margin_when_trailed_at_half: "Mean second-half margin when trailing at half" };
    return { headers: ["measurement", "published value"], rows: Object.entries(labels).map(([key, measurement]) => ({ measurement, "published value": (league as Record<string, unknown>)[key] })) };
  }
  if (Array.isArray(teams) && teams.every(team => team && typeof team === "object" && !Array.isArray(team))) {
    return { headers: ["team", "n_games", "front_runner_2h_margin", "comeback_2h_margin", "masked_below_floor"], rows: teams as Array<Record<string, unknown>> };
  }
  const sports = out.sports;
  if (sports && typeof sports === "object" && !Array.isArray(sports)) {
    const feeds = Object.entries(sports as Record<string, Record<string, unknown>>);
    return { caption: `All ${feeds.length} feeds`, headers: ["sport", "status", "n_series_used", "n_move_pairs", "final_hour_movement_share"], rows: feeds.map(([sport, values]) => {
      // No price pairs in the last hour is a coverage gap; the share is a measured zero only when that count is positive.
      const finalHour = (values.move_by_bucket as Record<string, { n?: unknown }> | null | undefined)?.["0-1h"];
      return { sport, ...values, ...(finalHour?.n === 0 ? { final_hour_movement_share: "Unavailable (no final-hour pairs)" } : {}) };
    }) };
  }
  return { headers: ["measurement", "published value"], rows: Object.entries(out).filter(([, value]) => ["string", "number", "boolean"].includes(typeof value)).slice(0, 6).map(([measurement, value]) => ({ measurement, "published value": value })) };
}

function value(value: unknown): string {
  return value == null ? "-" : typeof value === "number" ? Number(value.toFixed(6)).toString() : String(value);
}

const COUNT_FIELDS = [["n_games_usable", "usable games"], ["n_games", "games"], ["n_rows", "rows"]] as const;

/** Per-sport counts the artifact itself publishes; undefined (caption: "n not published") when it has none. */
function publishedCounts(out: Out): string | undefined {
  const sports = out.sports;
  if (!sports || typeof sports !== "object" || Array.isArray(sports)) return undefined;
  const parts = Object.entries(sports as Record<string, Record<string, unknown> | null>).flatMap(([sport, row]) => {
    const counts = COUNT_FIELDS.flatMap(([key, noun]) => {
      const n = row?.[key];
      return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? [`${n.toLocaleString("en-US")} ${noun}`] : [];
    });
    return counts.length ? [`${sport === "soccer_intl" ? "International soccer" : sport.toUpperCase()}: ${counts.join(", ")}`] : [];
  });
  return parts.length ? `Source counts: ${parts.join("; ")}` : undefined;
}

/** Sample sizes two MLB sources publish at the top level instead of per sport. */
function topLevelCounts(moduleId: string, out: Out): string | undefined {
  const count = (n: unknown) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString("en-US") : null;
  if (moduleId === "pitch_sequencing") {
    const total = count(out.n_transitions), all = Array.isArray(out.by_class) ? out.by_class.find(row => row?.class === "all") : undefined;
    const matrix = count(all?.n_in_matrix);
    return total && matrix ? `${total} transitions overall, ${matrix} in the all-count matrix` : undefined;
  }
  if (moduleId === "mlb_velo_bands") {
    const analyzed = count(out.n_analyzed), raw = count(out.n_pitches_raw);
    return analyzed && raw ? `${analyzed} pitches analyzed of ${raw} raw` : undefined;
  }
  return undefined;
}

export function ModuleDetail({ mod, out, insight, subtitle }: { mod: Mod; out: Out; insight: Insight | null; subtitle: string }) {
  const fatigueReview = mod.id === "novel_schedule_fatigue_tax";
  const timing = getTimingModuleEvidence(mod.id, out);
  const safeTitle = fatigueReview ? "Back-to-back schedule frequency" : timing?.title || insight?.title || (typeof out.stat_name === "string" && out.stat_name) || mod.title;
  const date = timing ? { asOf: timing.snapshotDate, dateKind: "published" as const } : artifactDate(out, mod.as_of);
  const asOf = provenanceDate(date.asOf, date.dateKind);
  const cited = fatigueReview ? [] : (insight?.cited || []).filter(cite => fact(cite.value));
  const descriptive = out.descriptive_only === true || /descriptive/i.test(insight?.caveat || "");
  const chart = mod.chart_path ? `${base}/img/showcase/${name(mod.chart_path)}` : null;
  const presentation = getPublishedChartPresentation(mod.id);
  const useChartImage = !timing && !!chart && presentation.approved;
  const pitchCount = out.n_pitches;
  const denominator = mod.id === "statcast_showcase" && typeof pitchCount === "number"
    && Number.isSafeInteger(pitchCount) && pitchCount >= 0
    ? `Source corpus: ${pitchCount.toLocaleString("en-US")} pitches (pitch-type mix base; panel samples may differ)`
    : topLevelCounts(mod.id, out) ?? publishedCounts(out);
  const drawnBeside = !timing && !!chart && DRAWN_BESIDE_IMAGE.has(mod.id);
  const replacement = fallbackData(out, mod.id);
  const evidence = classifyModuleEvidence(mod.id, mod.status, out);
  const integrityNotices = noticesForModules([mod.id]);
  const source = fatigueReview ? mod.out_path : cited[0]?.path || mod.out_path;
  const sourceHref = artifactUrl(source);
  // Rows of a source whose inputs are withdrawn are not printed as results.
  const underReview = integrityNotices.some(notice => notice.status === "under-review");
  const tables = !underReview && !timing && !chart && !cited.length && evidence.availability === "published" && mod.id !== "novel_stats_index" ? sourceTables(out) : [];
  const envelope: ScoutEnvelope = insight && !fatigueReview
    ? { status: descriptive ? "descriptive_only" : "ok", prose: insight.headline_insight || "", chips: cited.slice(0, 4).map(cite => ({ value: text(cite.value), label: cite.field, sourceArtifact: cite.path || mod.out_path, ...date, verdict: "descriptive_only" })) }
    : { status: "no_data", prose: "" };

  return <div className="wrap" style={{ paddingTop: 8 }}>
    {descriptive && <div className="mv-banner">Descriptive only - a measured pattern, not a forecast.</div>}
    <div className="mv-head"><div><div className="overline">Analytics module &middot; {asOf}</div><h1 className="serif">{safeTitle}</h1>{fatigueReview ? <p className="mv-sub">Published back-to-back counts and frequencies by team-season. The derived ORtg effect is under review.</p> : (timing?.summary || subtitle) && <p className="mv-sub">{timing?.summary || subtitle}</p>}</div>{useChartImage && <a className="mv-dl" href={chart} target="_blank" rel="noopener">View full size</a>}</div>
    <DataIntegrityNotice notices={integrityNotices} moduleIds={[mod.id]} />
    <div className="mv-grid"><div>
      {timing && <TimingModulePanel evidence={timing} source={mod.out_path} moduleId={mod.id} />}
      {useChartImage && <Figure source={mod.out_path} {...date} title={mod.title} denominator={denominator} note={presentation.readingNote} verdict="descriptive_only"><img src={chart} alt={cited.length ? `${mod.title} chart` : `${mod.title} chart. The values behind it are in the JSON file linked under Receipts.`} style={{ width: "100%", height: "auto", display: "block" }} /></Figure>}
      {drawnBeside && !useChartImage && <ModuleChart id={mod.id} artifact={out} table />}
      {!timing && chart && !useChartImage && <Figure source={mod.out_path} {...date} title={safeTitle} denominator={denominator} note={presentation.reason} verdict="descriptive_only"><div className="mv-data-figure" data-testid="published-data-figure" role="region" tabIndex={0} aria-label="Published replacement measurements (scrollable table)" data-scroll-region><table>{replacement.caption && <caption style={{ textAlign: "left", fontSize: 13, paddingBottom: 6 }}>{replacement.caption}</caption>}<thead><tr>{replacement.headers.map(header => <th scope="col" key={header}>{header.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{replacement.rows.map((row, index) => <tr key={index}>{replacement.headers.map(header => <td key={header}>{value(row[header])}</td>)}</tr>)}</tbody></table></div></Figure>}
      {!fatigueReview && <ModuleReadingGuide howToRead={insight?.how_to_read} />}
      <ModuleEvidence evidence={evidence} moduleId={mod.id} />
      {!underReview && !chart && !timing && <ModuleChart id={mod.id} artifact={out} />}
      {drawnBeside && useChartImage && <ModuleChart id={mod.id} artifact={out} table />}
      {tables.length > 0 && <SourceRows tables={tables} limits={sourceLimits(out)} source={mod.out_path} asOf={date.asOf} />}
      {!timing && !chart && !tables.length && evidence.availability === "published" && <div className="mv-nochart mono">{mod.id === "novel_stats_index" ? <>This source is the index of the experimental measurements. <Link href="/analytics/novel/">Open the experimental measurements page</Link></> : underReview ? "This source is under review because its inputs were withdrawn, so its rows are not shown here. The old file stays linked under Receipts as a record." : cited.length ? "Its cited measurements appear below." : "This source has no summary table on this page. Its measurements are in the source file linked under Receipts."}</div>}
      {!fatigueReview && !timing && evidence.availability !== "unavailable" && !(tables.length && envelope.status === "no_data") && <ScoutNote envelope={envelope} />}
      {!fatigueReview && insight?.what_it_means && <section className="mv-prose"><h2 className="overline">What it means</h2><p>{insight.what_it_means}</p></section>}
      {!fatigueReview && insight?.caveat && <section className="mv-caveat"><h2 className="overline">Caveats and confounds</h2><p>{insight.caveat}</p></section>}
    </div><aside className="mv-side"><section className="mv-box"><h2 className="serif">Receipts</h2>
      {fatigueReview ? <p className="mono">Derived effect receipts are under review; the schedule counts above remain available.</p> : timing ? <TimingModuleReceipts evidence={timing} /> : cited.length ? <div className="mv-table-scroll" role="region" tabIndex={0} aria-label="Published module receipts (scrollable table)" data-scroll-region><table><caption className="sr-only">Published module receipts</caption><tbody>{cited.map((cite: Cite, index) => <tr key={index}><th scope="row">{cite.field || "value"}</th><td className="tnum">{text(cite.value)}</td></tr>)}</tbody></table></div> : <p className="mono">No cited measurements are published for this module.</p>}
      <p className="mono mv-source">{fatigueReview && "Historical source artifact: "}{sourceHref ? <a href={sourceHref} download>{source}</a> : <>{source} (not published)</>}</p>
    </section><section className="mv-box"><h2 className="serif">Continue reading</h2><Link href="/analytics/browse">Back to the catalog</Link><Link href="/analytics/">Analytics by question</Link><Link href="/methodology/">Methodology</Link><Link href="/analytics/the-loop">Mechanism ledger</Link><Link href={`/analytics/ask/?q=${encodeURIComponent(timing?.askQuestion || mod.title)}`}>Ask Scout about this module</Link></section></aside></div>
    <RelatedReading kind="module" id={mod.id} />
    <style>{`.mv-banner{display:inline-block;margin:8px 0 24px;padding:8px 14px;border:1px solid var(--rule-strong);border-radius:8px;background:var(--paper-tint);font-size:13px}.mv-head{display:flex;justify-content:space-between;align-items:end;gap:20px;border-bottom:1px solid var(--rule-strong);padding-bottom:22px;margin-bottom:30px}.mv-dl{flex:none;white-space:nowrap}.mv-head h1{font-size:clamp(2.2rem,4.6vw,3.2rem);margin:4px 0;font-weight:500}.mv-sub,.mv-prose p,.mv-caveat p,.mv-reading p{color:var(--ink-2);line-height:1.6}.mv-dl,.mv-box a{color:var(--accent)}.mv-grid{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:40px}.mv-nochart,.mv-caveat,.mv-reading,.mv-data-figure{margin:20px 0;padding:18px;border:1px solid var(--rule);border-radius:var(--radius-card);background:var(--paper-tint)}.mv-reading h2{margin-bottom:6px}.mv-prose{margin:24px 0}.mv-box{padding:18px;margin-bottom:20px;border:1px solid var(--rule);border-radius:var(--radius-card);background:var(--paper-raised)}.mv-box h2{font-size:19px;font-weight:500;margin-bottom:12px}.mv-box table,.mv-data-figure table{width:100%;border-collapse:collapse}.mv-data-figure table{min-width:560px}.mv-box tbody th{overflow-wrap:anywhere;padding-right:10px}.mv-data-figure,.mv-table-scroll{overflow-x:auto}.mv-box td,.mv-box th,.mv-data-figure td,.mv-data-figure th{padding:7px 0;border-bottom:1px solid var(--rule);font-size:13px;text-align:left}.mv-box th,.mv-data-figure th{color:var(--ink-3);font-weight:500}.mv-box td:last-child{text-align:right;overflow-wrap:anywhere}.mv-source{overflow-wrap:anywhere}.mv-box a{display:block;margin-top:9px;font-size:14px}@media(max-width:820px){.mv-grid{grid-template-columns:1fr}.mv-head{align-items:start;flex-direction:column}}`}</style>
  </div>;
}
