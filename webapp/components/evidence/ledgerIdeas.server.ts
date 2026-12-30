// ledgerIdeas.server.ts -- the four public test ledgers, read from their published export
// (public/data/showcase/mechanism_ledger_export.json): which ideas did not hold up, sorted by
// reason, and three rejections worked through. Every number is read from a ledger row; a row or a
// phrase that is gone THROWS, so an example can never print a blank. Server-only (node:fs).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IDEA_NAME } from "./ideaNames";
import type { BarChart } from "./BarRows";

export const LEDGER_EXPORT = "webapp/public/data/showcase/mechanism_ledger_export.json";
const SPORTS = { basketball_nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis" } as const;
export type SportKey = keyof typeof SPORTS;
export const ledgerPath = (s: SportKey) => `domains/${s}/knowledge/validation_ledger.jsonl`;

type Row = { mechanism: string; verdict: string; bucket: string; effect: number | null; p: number | null; evidence: string };
export type Reason = "none" | "small" | "unsettled" | "untestable";
export const REASONS: Record<Reason, { label: string; meaning: string }> = {
  none: { label: "Did not pass its test", meaning: "It missed the bar set for its test, most often because chance could explain the result." },
  small: { label: "Clear, but too small", meaning: "Chance is an unlikely cause, but the effect is smaller than the minimum size the test asked for. It does not always point the expected way." },
  unsettled: { label: "Failed when repeated, or not settled", meaning: "It passed on some data and failed on other data, or only part of the test passed." },
  untestable: { label: "Could not be tested", meaning: "The data it needs is missing here, or cannot settle the question. I drew no conclusion from it." },
};
export type Idea = { key: string; name: string; reason: Reason; runs: number; sample: number | null };
export type SportIdeas = { key: SportKey; name: string; total: number; ideas: Idea[] };

/** Re-runs, and parts of one test, that the ledgers file under a name of their own -> the idea's first name. */
const RERUN_OF: Record<string, string> = {
  q1_slow_start_persists_replication_2024_25: "q1_slow_start_persists_split_half",
  timeout_interrupts_opponent_run_replication_2022_23: "timeout_interrupts_opponent_run",
  transition_rate_split_half_persistence: "transition_frequency_pace_mismatch",
  transition_rate_margin_relation: "transition_frequency_pace_mismatch",
  referee_card_rate_persistence_at_scale: "referee_card_rate_persistence",
  home_advantage_neutral_split_half_by_era: "home_advantage_neutral_vs_true_goal_diff",
  home_advantage_neutral_vs_true_win_rate: "home_advantage_neutral_vs_true_goal_diff",
  tiebreak_skill_persistence_partial: "tiebreak_skill_persistence_split_half",
};
export function ideaKey(mechanism: string): string {
  const k = mechanism.replace(/__.*$/, "").replace(/^(meta_label_divergence_bucket)_.*$/, "$1")
    .replace(/^(?:boxdetail_)?(ast|fast_break_pts|largest_lead|paint_pts|tov_pts)_persistence_.*$/, "boxdetail_$1_persistence_and_margin");
  return RERUN_OF[k] ?? k;
}

let cache: Record<SportKey, Row[]> | null = null;
function ledger(): Record<SportKey, Row[]> {
  if (!cache) {
    const d = JSON.parse(readFileSync(join(process.cwd(), "..", LEDGER_EXPORT), "utf-8").replace(/\bNaN\b/g, "null"));
    cache = Object.fromEntries(Object.keys(SPORTS).map((s) => [s, d.by_sport[s].mechanisms])) as Record<SportKey, Row[]>;
  }
  return cache;
}

const held = (r: Row) => r.bucket === "confirmed" && r.verdict !== "ARTIFACT_CONFIRMED";

/** Why an idea is on the list; null when every test of it that could be run held up. */
export function reasonOf(all: Row[]): Reason | null {
  // A first try that lacked data says nothing once a later one ran (true of every mixed idea in the ledgers).
  const rows = all.filter((r) => r.bucket !== "not_testable");
  if (!rows.length) return "untestable";
  if (rows.every(held)) return null;
  if (rows.some((r) => held(r) || /^(PROVISIONAL|PARTIAL|FAILED_REPLICATION|ARTIFACT_CONFIRMED)$/.test(r.verdict))) return "unsettled";
  // The tests ask for p below 0.01 AND a minimum size, so a row that failed below 0.01 failed on size.
  // The run on all the data decides where there is one; its split halves hold less data.
  const whole = rows.filter((r) => r.p != null && !r.mechanism.includes("__"));
  const p = (whole.length ? whole : rows).map((r) => r.p).filter((v): v is number => v != null);
  return p.length > 0 && p.every((v) => v < 0.01) ? "small" : "none";
}

const ORDER = Object.keys(REASONS) as Reason[];

export function rejectedIdeas(): SportIdeas[] {
  return (Object.keys(SPORTS) as SportKey[]).map((sport) => {
    const groups = new Map<string, Row[]>();
    for (const r of ledger()[sport]) groups.set(ideaKey(r.mechanism), [...(groups.get(ideaKey(r.mechanism)) ?? []), r]);
    const ideas: Idea[] = [];
    for (const [key, rows] of groups) {
      const reason = reasonOf(rows);
      if (!reason) continue;
      const sizes = rows.map((r) => Number(/(?:^|; )n=(\d+)/.exec(r.evidence)?.[1] ?? 0));
      ideas.push({ key, name: IDEA_NAME[key] ?? key, reason, runs: rows.length, sample: Math.max(...sizes) || null });
    }
    ideas.sort((a, b) => ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason) || a.name.localeCompare(b.name));
    return { key: sport, name: SPORTS[sport], total: groups.size, ideas };
  });
}

function one(sport: SportKey, mechanism: string, has = ""): Row {
  const r = ledger()[sport].find((x) => x.mechanism === mechanism && x.evidence.includes(has));
  if (!r) throw new Error(`ledgerIdeas: ${sport} has no row ${mechanism} ${has}`);
  return r;
}
function read(r: Row, re: RegExp): string[] {
  const m = re.exec(r.evidence);
  if (!m) throw new Error(`ledgerIdeas: ${r.mechanism} no longer reads ${re}`);
  return m.slice(1);
}
const int = (v: string | number) => Number(v).toLocaleString("en-US");
const pText = (p: number | null) => (p == null ? "not recorded" : p < 0.001 ? "below 0.001" : p.toFixed(3));

export type Example = { sport: SportKey; key: string; idea: string; reason: Reason; test: string; chart: BarChart; decision: string };

export function workedExamples(): Example[] {
  const rest = ["h1", "h2"].map((h) => one("basketball_nba", `rest_differential_margin__${h}`));
  const restGames = rest.map((r) => read(r, /n=(\d+)/)[0]);

  const ace = one("tennis", "ball_cycle_ace_rate");
  const [fresh, nFresh, worn, nWorn] = read(ace, /post-change\) ([\d.]+) \(n=(\d+)\) vs worn\(pre-change\) ([\d.]+) \(n=(\d+)\)/);
  const pct = (v: string) => `${(100 * Number(v)).toFixed(2)}%`;

  const seasons = ["2023", "2024", "2025"].map((season) => {
    const r = one("mlb", "reliever_3in3d_fatigue", `season=${season}`);
    const [tired, nTired, rested, nRested] = read(r, />=2 \(([\d.]+), n=(\d+)\) vs appearances_last_3d==0 \(([\d.]+), n=(\d+)\)/);
    return { season, r, tired, nTired, rested, nRested };
  });
  const worse = seasons.filter((s) => Number(s.tired) > Number(s.rested)).map((s) => s.season);
  const passed = seasons.filter((s) => held(s.r)).map((s) => s.season);
  one("mlb", "reliever_3in3d_fatigue__combined", "REVERSE direction"); // the closing row the decision quotes

  return [
    {
      sport: "basketball_nba", key: "rest_differential_margin", idea: IDEA_NAME.rest_differential_margin, reason: "none",
      test: "I split the games by date into two halves. In each half I measured the link between the home team's extra rest days and its winning margin. A link of 0 means none; 1 or -1 is the strongest possible.",
      chart: {
        title: "The link is close to zero in both halves",
        unit: "Size of the link between extra rest and margin, on a scale from 0 to 1",
        max: 1,
        rows: rest.map((r, i) => ({ label: i ? "Second half of the games" : "First half of the games", note: `${int(restGames[i])} games`,
          bars: [{ value: Math.abs(r.effect!), text: r.effect!.toFixed(3) }] })),
        caption: `NBA, ${restGames.map(int).join(" and ")} games. Chance alone would give a link this large often (p = ${rest.map((r) => pText(r.p)).join(" and ")}). It looks at team rest only, not at who played.`,
      },
      decision: "Recorded as no effect, in both halves. Both links even point slightly the wrong way.",
    },
    {
      sport: "tennis", key: "ball_cycle_ace_rate", idea: IDEA_NAME.ball_cycle_ace_rate, reason: "small",
      test: "Tennis balls are changed during a match. I compared the share of points won with an ace in the first two games after a change with the share just before one.",
      chart: {
        title: "Fresh balls do bring more aces, but very few more",
        unit: "Share of points that are aces",
        rows: [
          { label: "Fresh balls", note: `${int(nFresh)} points`, bars: [{ value: Number(fresh), text: pct(fresh) }] },
          { label: "Worn balls", note: `${int(nWorn)} points`, bars: [{ value: Number(worn), text: pct(worn), series: "light" }] },
        ],
        caption: `${int(Number(nFresh) + Number(nWorn))} Grand Slam points. Chance is an unlikely cause (p ${pText(ace.p)}). The points come from far fewer matches, so they are not independent.`,
      },
      decision: "Set aside. A test here must also show a gap of a minimum size, and this one is smaller. The minimum is written in the private test code, not in the public row.",
    },
    {
      sport: "mlb", key: "reliever_3in3d_fatigue", idea: IDEA_NAME.reliever_3in3d_fatigue, reason: "unsettled",
      test: "I ran the same test on three seasons, one by one. It compares the quality of contact allowed (expected weighted on-base average, lower is better for the pitcher) by relievers with two or more recent outings and by rested ones.",
      chart: {
        title: `Tired relievers did worse in only ${worse.length} of ${seasons.length} seasons`,
        unit: "Expected weighted on-base average allowed; lower is better for the pitcher",
        rows: seasons.map((s) => ({ label: s.season, note: `${int(s.nTired)} tired and ${int(s.nRested)} rested outings; p = ${pText(s.r.p)}`,
          bars: [{ name: "tired", value: Number(s.tired), text: s.tired }, { name: "rested", value: Number(s.rested), text: s.rested, series: "light" as const }] })),
        caption: "MLB relief outings. The tired group is small in every season, and managers choose who pitches again, so the two groups are not alike.",
      },
      decision: `Rejected. Only season ${passed.join(" and ")} passed on its own, and it says the opposite of the idea: the tired pitchers did better. The log names the likely cause: which pitchers get used again is a choice, not chance.`,
    },
  ];
}
