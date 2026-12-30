// claimBrief.server.ts -- the opening of each /evidence/<claim>/ page: the claim in one plain
// sentence, one number with its sample and interval, the public file it sits in, and the command
// that prints the same number from a clone. Text is written here; every number is read from the
// named file at build time, never typed. A missing file or field THROWS: a page must not open
// with a blank where a number was promised.
// It also returns the sections of docs/evidence/<slug>.md that lib/evidence.server does not render.
// Server-only (node:fs).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { COMMIT_COUNTS, COMMIT_COUNT_COMMANDS, agentShare } from "@/app/(terminal)/about/commitCounts";
import { rewriteEvidenceLinks } from "@/lib/evidenceLinks";
import { listClaimSlugs, omittedHeadings, RETRACTION_SLUG } from "@/lib/evidence.server";
import { RETRACTED_TOKENS } from "@/lib/packetVerdicts";

const ROOT = join(process.cwd(), "..");
const SHOWCASE = "scripts/platformkit/analytics_showcase";
const out = (id: string) => `${SHOWCASE}/out/${id}.json`;

type Path = Array<string | number>;
type Shown = { number: string; of: string; sample: string; interval?: string };
type Spec = {
  title: string;
  says: string;
  file: string;
  /** The fields the number is made of, in the order `show` takes them and the command prints them. */
  fields?: (d: any) => Path[];
  show?: (...v: any[]) => Shown;
  /** A limit the reader needs beside the number. */
  limit?: string;
  /** For a claim with no number in a public JSON file: why, and what can be run instead. */
  noNumber?: string;
  command?: string;
  expect?: string;
};

export type ClaimBrief = {
  title: string;
  says: string;
  file: string;
  number: (Shown & { interval: string }) | null;
  noNumber: string | null;
  limit: string | null;
  /** Commands that run in a public clone, or null when nothing public reproduces the claim. */
  commands: string | null;
  expect: string | null;
};

const n = (v: number) => v.toLocaleString("en-US");
const pct = (v: number) => `${(100 * v).toFixed(1)}%`;
const b4 = (v: number) => v.toFixed(4);
const signed = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`;
export const NO_INTERVAL = "Not in this file. Read the number as a description, not as a test result.";
const PRIVATE_CODE = "The code behind this page is private, and no public data file holds its result, so I show no headline number here.";

const SPECS: Record<string, Spec> = {
  "agent-fleet-direction": {
    title: "How one person built this with AI agents",
    says: "I directed AI coding agents; they wrote most of the commits, and I set the checks and made the keep-or-reject decisions.",
    file: "webapp/app/(terminal)/about/commitCounts.ts",
    limit: "The trailer names an agent only when the commit message carries it, so the share is a lower bound. Older counts on this page were taken before the history was rewritten and no longer reproduce.",
  },
  "ai-engineering": {
    title: "How the language-model parts are tested",
    says: "The question-answering layer is checked against a fixed list of questions, and a correct refusal counts as a pass.",
    file: out("qa_coverage_stats"),
    fields: () => [["qa_regression_bank", "n_pass"], ["qa_regression_bank", "n_entries"]],
    show: (pass, all) => ({ number: `${pass} of ${all}`, of: "test questions handled as the rules require", sample: `${all} questions` }),
    limit: "I wrote the questions myself. This is a regression test, not an outside evaluation.",
  },
  "analytical-depth": {
    title: "An inventory of the published measurements",
    says: "Each measurement on this page has a saved result file, and generated facts were compared with the data they came from.",
    file: out("claims_corpus_meta"),
    fields: () => [["generated_vs_validated", "n_verified"], ["generated_vs_validated", "n_claims_sampled_for_validation"], ["generated_vs_validated", "n_claims_generated"]],
    show: (ok, sampled, made) => ({ number: `${n(ok)} of ${n(sampled)}`, of: "sampled facts that matched their source data", sample: `${n(sampled)} sampled from ${n(made)} generated facts` }),
    limit: "Most of these facts are simple rankings. A match means the fact was copied correctly, not that it predicts anything.",
  },
  "answer-engine": {
    title: "An answer engine that refuses when it has no data",
    says: "Each question goes to one fixed lookup, and the engine says it has no answer instead of guessing.",
    file: out("qa_coverage_stats"),
    fields: () => [["coverage_stress", "n_expects_answer_true_ok"], ["coverage_stress", "n_expects_answer_true"], ["coverage_stress", "n_rows"]],
    show: (ok, all, rows) => ({ number: `${n(ok)} of ${n(all)} (${pct(ok / all)})`, of: "answerable questions that got an answer", sample: `${n(rows)} test questions, of which ${n(all)} should have an answer` }),
    limit: "Most answerable questions are still refused.",
  },
  "calibration-decomposition": {
    title: "Why my in-game forecast trails the market",
    says: "During MLB games my forecast scores worse than the live market price, mainly because the price holds more information.",
    file: out("murphy_decomposition"),
    fields: () => [["sports", "mlb", "model_prob", "brier"], ["sports", "mlb", "market_prob", "brier"], ["sports", "mlb", "n_rows"]],
    show: (model, market, rows) => ({ number: `${b4(model)} against ${b4(market)}`, of: "Brier score of my model against the market's (lower is better)", sample: `${n(rows)} moments in MLB games` }),
    limit: "Moments from the same game are not independent, so the real sample is much smaller than the count of moments.",
  },
  "cross-corpus-replication": {
    title: "Does a finding hold on a second data set?",
    says: "I call a finding replicated only when it holds on data that played no part in finding it; the tennis rating below did, in both directions.",
    file: out("tennis_showcase"),
    fields: () => ["atp_train_wta_test", "wta_train_atp_test"].flatMap((dir) =>
      ["brier_base", "brier_prior", "n_test_states"].map((k) => ["pregame_prior_cross_corpus", "directions", dir, k])),
    show: (b1, p1, n1, b2, p2, n2) => ({ number: `${b4(b1)} to ${b4(p1)}, and ${b4(b2)} to ${b4(p2)}`, of: "Brier score without and then with the pregame rating, each way round (lower is better)", sample: `${n(n1)} and ${n(n2)} match states from the tour that was held out` }),
    limit: "This compares my model with a simpler version of itself, not with the market.",
  },
  "cv-pipeline": {
    title: "From NBA broadcast video to court positions (paused)",
    says: "An earlier basketball pipeline turned broadcast video into court positions; it is paused, and how close those positions are to the truth was never measured.",
    file: out("cv_tracking_stats"),
    fields: () => [["n_games"], ["total_rows"]],
    show: (games, rows) => ({ number: `${n(games)} games`, of: "with at least one saved row of video features", sample: `${n(rows)} rows` }),
    limit: "This counts output. It says nothing about quality.",
  },
  "data-layer": {
    title: "Where the data comes from and how gaps are shown",
    says: "Data for four sports comes from public sources, each row is dated so a forecast cannot read the future, and missing data is reported.",
    file: out("statcast_showcase"),
    fields: () => [["n_pitches"], ["framing_ingredient_coverage", 0, "non_null_pct"]],
    show: (pitches, filled) => ({ number: `${n(pitches)} pitches`, of: "in the MLB pitch table used here", sample: `one season; pitch location is filled in on ${filled}% of rows` }),
  },
  "devig-stack": {
    title: "Removing the bookmaker's margin from a price",
    says: "A bookmaker's price includes a margin, so I remove it before comparing; on the NBA sample the choice of method barely changes the market's score.",
    file: "docs/evidence/CANONICAL_FIGURES.json",
    fields: (d) => {
      const at = (key: string) => (d.figures as Array<{ key: string }>).findIndex((f) => f.key === key);
      const [shin, prop] = [at("nba_ml_pregame_vs_close_shin"), at("nba_ml_pregame_vs_close_proportional")];
      return [["figures", shin, "close"], ["figures", prop, "close"], ["figures", shin, "n"]];
    },
    show: (shin, prop, games) => ({ number: `${b4(shin)} and ${b4(prop)}`, of: "Brier score of the NBA closing price under the Shin and the proportional method", sample: `${n(games)} NBA games` }),
  },
  "entity-atlas": {
    title: "Reference cards for players and teams",
    says: "The site holds one small card per player or team, and the total can be counted from a public file.",
    file: out("site_manifest"),
    fields: () => [["atlas_card_count"]],
    show: (cards) => ({ number: `${n(cards)} cards`, of: "published across the four sports", sample: "a full count, not a sample" }),
    limit: "Cards describe past data. They are not forecasts.",
  },
  "execution-honesty": {
    title: "Paper orders only: no path to a real order",
    says: "The order system records what it would have done and has no code that sends an order to a market.",
    file: out("paper_execution_audit"),
    fields: () => [["n_executed_filled"], ["n_records"]],
    show: (real, all) => ({ number: `${real} of ${all}`, of: "recorded paper orders were real orders", sample: `${all} paper records` }),
    limit: "Whether the paper prices were better than the closing price could not be measured: no separate closing price was saved.",
  },
  "industry-metrics": {
    title: "Which public player metrics my data can support",
    says: "I checked the well-known player metrics against my data and list the ones I cannot compute instead of imitating them.",
    file: out("player_metric_landscape"),
    fields: () => [["coverage", "rows"], ["coverage", "unique_players"], ["coverage", "unique_games"]],
    show: (rows, players, games) => ({ number: `${n(rows)} player-games`, of: "of box scores the check was made on", sample: `${n(players)} players in ${n(games)} NBA games` }),
    limit: "Having the input columns does not mean a branded metric is reproduced.",
  },
  "ingame-conditioning": {
    title: "What the live score adds to a forecast",
    says: "Knowing the score improves my forecast over my own pregame one, but after the first quarter of NBA games the market is still better.",
    file: "scripts/platformkit/benchmarks/crps_market/last_run_ingame_nba_winprob_ALLGAMES_v3.json",
    fields: () => ["model_brier_mean", "market_brier_mean", "n"].map((k): Path => ["checkpoints", "end_q1", k])
      .concat([["checkpoints", "end_q1", "paired_delta_95ci", 0], ["checkpoints", "end_q1", "paired_delta_95ci", 1]]),
    show: (model, market, games, lo, hi) => ({ number: `${b4(model)} against ${b4(market)}`, of: "Brier score after the first quarter, my model against the market (lower is better)", sample: `${n(games)} NBA games`, interval: `${signed(lo)} to ${signed(hi)} (95%, market minus model; below zero means the market is better)` }),
    limit: "One set of games. At the three later checkpoints the interval includes zero, so I cannot tell who is better.",
  },
  "knowledge-engine": {
    title: "Testing common sports beliefs one by one",
    says: "I write each belief down as a hypothesis, test it, and keep the result whichever way it goes.",
    file: out("mechanism_survival"),
    fields: () => [["overall", "n_confirmed"], ["overall", "n_testable"], ["overall", "n"]],
    show: (held, tested, all) => ({ number: `${held} of ${tested}`, of: "testable entries that held up in their own test", sample: `${all} entries; ${all - tested} could not be tested` }),
    limit: "Repeat runs of one idea each count, and most passed on one data set only. The script's own check recounts the current logs, so its total can differ slightly.",
  },
  "leak-instruments": {
    title: "Checks that catch a forecast reading the future",
    says: "These checks look for the usual ways a sports forecast fools its author, such as training on data from after the game.",
    file: "scripts/platformkit/eval_gate/walkforward.py",
    noNumber: "This page describes checks, not a measurement. Most of them are private code; the date-split check is public and has its own test.",
    command: "pip install pytest numpy\npython -m pytest scripts/platformkit/eval_gate/test_walkforward.py -q",
    expect: "every test passes",
  },
  "market-disagreement": {
    title: "When my model and the market disagree",
    says: "When my in-game MLB forecast is far from the market price, the market is usually closer to what happened.",
    file: out("market_disagreement_profile"),
    fields: (d) => {
      const i = (d.sports.mlb as unknown[]).length - 1; // the widest-disagreement bucket is the last one
      return ["bucket", "model_closer_rate", "n"].map((k) => ["sports", "mlb", i, k]);
    },
    show: (bucket, rate, rows) => ({ number: pct(rate), of: `of the time my model was the closer one, when the two differed by ${String(bucket).replace(">=", "").replace(/^\./, "0.")} or more`, sample: `${n(rows)} moments in MLB games` }),
    limit: "Moments from the same game are not independent.",
  },
  "mcp-live-demo": {
    title: "Asking the forecaster questions from Claude",
    says: "A private server lets an AI assistant query the forecaster and returns the source file with each answer.",
    file: "docs/USE_WITH_CLAUDE.md",
    noNumber: PRIVATE_CODE,
  },
  "novel-analytics": {
    title: "Measurements I built, and who did them first",
    says: "Each measurement here is compared with the closest earlier work, and none is claimed as a new method.",
    file: out("info_arrival_curve"),
    noNumber: "This page is a set of separate measurements, so no single number stands for it. The file below holds the first one, with my own rating of how new it is.",
    command: `python -c "import json; d = json.load(open('${out("info_arrival_curve")}', encoding='utf-8')); print(d['novelty']['verdict'])"`,
    expect: "INCREMENTAL (a small step on earlier work)",
  },
  "operations-reliability": {
    title: "What happens when the unattended system fails",
    says: "The nightly paper run is built to leave a record when it fails, and those records show that most days did not finish.",
    file: "docs/evidence/DESK_UPTIME_2026-10-20.json",
    fields: () => [["scored_complete"], ["days"], ["scheduled"], ["window", 0], ["window", 1]],
    show: (done, days, scheduled, from, to) => ({ number: `${done} of ${days} days`, of: "ended with a complete scored record", sample: `${days} days, ${from} to ${to}; ${scheduled} of them had a schedule file` }),
    limit: "The run lives on one laptop, so it stops when the laptop is off or asleep.",
  },
  "player-props": {
    title: "How far off the player projections are",
    says: "The average miss of a player projection depends on how it was tested, so each figure is published with its test.",
    file: "docs/evidence/player-props.md",
    noNumber: "The two tests and their figures are in the table further down. The script and the data are private, so a reader cannot recompute them.",
  },
  "possession-simulator": {
    title: "A game simulator built from single possessions",
    says: "The simulator plays a game one possession at a time, so links between teammates' scoring come from the play and not from a setting.",
    file: "docs/architecture/possession-simulator.md",
    noNumber: PRIVATE_CODE,
  },
  "retraction-story": {
    title: "Figures I withdrew",
    says: "I withdrew my own headline figures after finding the errors behind them; each one is listed with its cause and what replaces it.",
    file: "docs/JOB_EVIDENCE_PACKET.md",
    noNumber: "The withdrawn figures are shown only on the retraction record.",
  },
  "true-intelligence": {
    title: "What-if estimates: a team without its best player",
    says: "I estimate how much a team's chance of winning would fall without its top player; these are what-if sums, not measured effects.",
    file: out("cf_star_removal"),
    fields: () => [["teams", 0, "player_name"], ["teams", 0, "p_win_with"], ["teams", 0, "p_win_without"], ["n_teams"]],
    show: (name, withP, without, teams) => ({ number: `${pct(withP)} to ${pct(without)}`, of: `estimated chance of beating an average team with and without ${name}, the largest drop in the file`, sample: `${teams} NBA teams, one player each` }),
    limit: "Too large to take literally: the estimate also counts the teammates who shared the floor with him.",
  },
};

function at(d: any, path: Path, file: string): any {
  const v = path.reduce((o, k) => o?.[k], d);
  if (v === undefined || v === null) throw new Error(`claimBrief: ${file} has no ${path.join(".")}`);
  return v;
}

const pyPath = (p: Path) => `d${p.map((k) => (typeof k === "number" ? `[${k}]` : `['${k}']`)).join("")}`;

/** The self-check of the script that wrote an out/<id>.json, when the public tree holds one. */
function selfCheck(file: string): string | null {
  const id = new RegExp(`^${SHOWCASE}/out/([a-z0-9_]+)\\.json$`).exec(file)?.[1];
  const script = id ? `${SHOWCASE}/${id}.py` : null;
  if (!script || !existsSync(join(ROOT, script))) return null;
  return readFileSync(join(ROOT, script), "utf-8").includes("--check") ? `python ${script} --check` : null;
}

/** The plain opening of one claim page; null for a slug nobody has written one for. */
export function claimBrief(slug: string): ClaimBrief | null {
  const s = Object.hasOwn(SPECS, slug) ? SPECS[slug] : null;
  if (!s) return null;
  if (!existsSync(join(ROOT, s.file))) throw new Error(`claimBrief: ${slug} names ${s.file}, which is not in this tree`);
  const base = { title: s.title, says: s.says, file: s.file, limit: s.limit ?? null, noNumber: s.noNumber ?? null };
  if (slug === "agent-fleet-direction") {
    const c = COMMIT_COUNTS;
    return { ...base,
      number: { number: `${n(c.agentCoAuthored)} of ${n(c.total)} (${agentShare(c)})`, of: "public commits whose message names an AI agent as co-author", sample: `every public commit up to ${c.asOf}`, interval: "Not needed: a full count, not a sample." },
      commands: `${COMMIT_COUNT_COMMANDS.total}\n${COMMIT_COUNT_COMMANDS.agentCoAuthored}`,
      expect: `${c.total} and ${c.agentCoAuthored} (in a full clone, not a shallow one)` };
  }
  if (!s.fields || !s.show) return { ...base, number: null, commands: s.command ?? null, expect: s.expect ?? null };
  const d = JSON.parse(readFileSync(join(ROOT, s.file), "utf-8"));
  const paths = s.fields(d);
  const values = paths.map((p) => at(d, p, s.file));
  const shown = s.show(...values);
  // A Windows console cannot print every name, so a non-ASCII value is shown on the page only.
  const printed = paths.map((p, i) => [p, values[i]] as const).filter(([, v]) => /^[\x20-\x7e]*$/.test(String(v)));
  const print = `python -c "import json; d = json.load(open('${s.file}', encoding='utf-8')); print(${printed.map(([p]) => pyPath(p)).join(", ")})"`;
  return { ...base,
    number: { ...shown, interval: shown.interval ?? NO_INTERVAL },
    commands: [print, selfCheck(s.file)].filter(Boolean).join("\n"),
    expect: printed.map(([, v]) => v).join(" ") };
}

export const CLAIM_BRIEF_SLUGS = Object.keys(SPECS);

export type DocSection = { heading: string; md: string };
/** Text written to a hirer, not to a reader checking a claim; it stays in the source document. */
export const ADDRESSED_TO_HIRERS = /hire signal|hiring|recruiter|interview|\bemployer|teams hire/i;

/**
 * The sections of the claim's document that buildClaimPage drops (most of the tables live there).
 * `kept` holds back a section that quotes a withdrawn figure or is addressed to a hirer: the page
 * names it and links the document. Images and figure captions are cut: the page shows them itself.
 */
export function restOfDocument(slug: string): { sections: DocSection[]; kept: string[] } {
  if (!/^[a-z0-9-]+$/.test(slug)) return { sections: [], kept: [] };
  const file = join(ROOT, "docs", "evidence", `${slug}.md`);
  if (!existsSync(file)) return { sections: [], kept: [] };
  const body = rewriteEvidenceLinks(
    readFileSync(file, "utf-8").replace(/\r\n/g, "\n").split("<!-- nav-footer -->")[0],
    new Set([...listClaimSlugs(), RETRACTION_SLUG]), process.env.NEXT_PUBLIC_BASE_PATH || "");
  const sections: DocSection[] = [];
  const kept: string[] = [];
  const parts = body.split(/^## +(.+)$/m);
  const wanted = new Set(omittedHeadings(body));
  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i].trim();
    if (!wanted.has(heading)) continue;
    const md = parts[i + 1].replace(/!\[[^\]]*\]\([^)]+\)/g, "").replace(/\*Figure:[\s\S]*?\*(?=\s*(?:\n\n|$))/g, "").trim();
    if (ADDRESSED_TO_HIRERS.test(`${heading} ${md}`) || RETRACTED_TOKENS.some((t) => md.includes(t))) kept.push(heading);
    else sections.push({ heading, md });
  }
  return { sections, kept };
}
