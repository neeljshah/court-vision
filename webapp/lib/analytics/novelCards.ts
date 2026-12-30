// Pure field selection for the experimental-measurement cards. Artifacts use
// several published shapes, so this module deliberately contains no filesystem
// access and can be checked with small fixtures.

type Row = Record<string, unknown>;
export type CardVerdict = "confirmed" | "null" | "contradicted" | "descriptive" | "mixed" | "under-review";

export interface NovelMeasurement {
  lead: string;
  leadLabel: string;
  denominator: string;
  interval?: string;
  verdict: CardVerdict;
  result: string;
  limitation: string;
}

const record = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(record) : [];
const text = (value: unknown): string => value == null ? "" : String(value);
const number = (value: unknown): string => text(value);
const count = (value: unknown): string => Number(value).toLocaleString("en-US");
const interval = (value: unknown): string | undefined => {
  const values = Array.isArray(value) ? value : [];
  return values.length === 2 ? `[${number(values[0])}, ${number(values[1])}]` : undefined;
};
const largest = (items: Row[], field: string): Row =>
  items.reduce((best, item) => Number(item[field]) > Number(best[field]) ? item : best, items[0] || {});
const first = (...values: unknown[]): string => values.map(text).find(Boolean) || "";
const firstConfound = (value: unknown): unknown => Array.isArray(value) ? value[0] : undefined;
const sentence = (value: string): string => value.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() || value;
const limitation = (artifact: Row): string => sentence(first(artifact.caveat, firstConfound(artifact.declared_confounds)));
const artifactVerdict = (artifact: Row): CardVerdict => {
  const verdict = text(artifact.verdict).toLowerCase();
  const confounds = Array.isArray(artifact.declared_confounds) ? artifact.declared_confounds.join(" ").toLowerCase() : "";
  return verdict.startsWith("recorded as a null") || confounds.includes("honest null") ? "null" : "descriptive";
};
const normalizedClaim = (claim: Row): string => typeof claim.claim === "string" ? claim.claim.trim().replace(/[.!?]+$/, "").trim() : "";
const claimText = (claims: Row[]): string => claims.map(normalizedClaim).filter(Boolean).join("; ");
const claimSummary = (label: "confirmed" | "contradicted", claims: Row[]): string =>
  `${label === "confirmed" ? "Confirmed" : "Contradicted"} ${claims.length === 1 ? "claim" : "claims"}: ${claimText(claims)}.`;
const hasClaimText = (claim: Row): boolean => Boolean(normalizedClaim(claim));

export function countWord(value: number): string {
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const word = words[value] || String(value);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const sportName = (sport: unknown): string =>
  text(sport) === "soccer_intl" ? "International soccer" : text(sport) === "tennis" ? "Tennis" : text(sport).toUpperCase();

/** Picks the published lead fields for one artifact without re-deriving a result. */
export function selectNovelMeasurement(id: string, artifact: Row): NovelMeasurement {
  const headline = text(artifact.headline);
  const fallback = limitation(artifact);
  const results = rows(artifact.results);

  if (id === "novel_line_half_life") {
    const item = largest(results, "n_move_pairs");
    const span = record(item.observation_window), whole = record(artifact.observation_window);
    const days = results.map((entry) => Number(record(entry.observation_window).days));
    return { lead: text(item.half_life_label), leadLabel: `hours before the start, ${sportName(item.sport)}`, denominator: `${count(item.n_move_pairs)} move pairs, ${text(span.start)} to ${text(span.end)}`, verdict: artifactVerdict(artifact), result: `Hours before the start by which half of the pre-game line movement had happened: ${results.map((entry) => `${sportName(entry.sport)} ${text(entry.half_life_label)}`).join(", ")}. Capture windows run ${Math.min(...days)} to ${Math.max(...days)} days per sport between ${text(whole.start)} and ${text(whole.end)}, not a season.`, limitation: fallback };
  }
  if (id === "novel_live_clock_fraction") {
    const item = largest(results, "live_clock_fraction");
    return { lead: number(item.live_clock_fraction), leadLabel: `median share of the game clock gone when the deciding gap became permanent, ${sportName(item.sport)}`, denominator: `${count(item.n_games_decided)} decided games of ${count(item.n_games_total)} usable`, verdict: artifactVerdict(artifact), result: `${results.map((entry) => `${sportName(entry.sport)}: ${number(entry.live_clock_fraction)} at a gap of ${number(entry.near_median_threshold)} or more ${text(entry.unit)} (${count(entry.n_games_decided)} of ${count(entry.n_games_total)} games)`).join("; ")}.`, limitation: fallback };
  }
  if (id === "novel_load_bearing_index") {
    const item = results.reduce((best, entry) => Number(record(entry.estimator_a_elo_onoff).delta_winprob) > Number(record(best.estimator_a_elo_onoff).delta_winprob) ? entry : best, results[0] || {});
    const a = record(item.estimator_a_elo_onoff), b = record(item.estimator_b_raw_withwithout), agreement = record(artifact.agreement_summary);
    // The upper-bound caveat is the source's own: cf_star_removal.json labels its on/off input a CEILING.
    return { lead: number(a.delta_winprob), leadLabel: `estimated win-probability drop without ${text(a.player_name)}, ${text(item.team)} (the largest of any team)`, denominator: `${count(results.length)} teams`, verdict: artifactVerdict(artifact), result: `The two methods name the same player for ${count(agreement.n_agree)} of ${count(agreement.n_teams_both_estimators)} teams. The two methods use different seasons. For ${text(item.team)}, the second method names ${text(b.player_name)} (win-rate difference ${number(b.delta_win_rate)}). The first method is an upper bound: it overstates one player's value.`, limitation: fallback };
  }
  if (id === "novel_market_foresight_premium") {
    const grouped = record(artifact.results);
    const names = Object.keys(grouped);
    const name = names.reduce((best, entry) => Number(record(grouped[entry]).mfp_mean) > Number(record(grouped[best]).mfp_mean) ? entry : best, names[0] || "");
    const item = record(grouped[name]);
    const ends = names.map((entry) => {
      const points = rows(record(grouped[entry]).checkpoints);
      const start = points[0] || {}, end = points[points.length - 1] || {};
      return `${sportName(entry)}: mean ${number(record(grouped[entry]).mfp_mean)}, first checkpoint ${number(start.mfp)} (n=${count(start.n)}), last ${number(end.mfp)} (n=${count(end.n)})`;
    }).join("; ");
    return { lead: number(item.mfp_mean), leadLabel: `mean skill gap per bit of remaining uncertainty, ${sportName(name)}`, denominator: `${count(item.n_checkpoints)} in-game checkpoints`, verdict: artifactVerdict(artifact), result: `${ends}. The values move up and down between checkpoints, so the endpoints do not show a trend.`, limitation: fallback };
  }
  if (id === "novel_overreaction_harvest_gap") {
    const item = largest(results, "ohg");
    return { lead: "Under review", leadLabel: "harvest gap withheld", denominator: `${count(item.max_disagreement_n)} observations in the superseded composition`, verdict: "under-review", result: "Both input files were rebuilt after this figure was composed, so the published value no longer matches its sources. It must be recomposed before it can be reported.", limitation: "The earlier result was recorded as a null: at maximum disagreement the in-play market price was usually closer to the outcome than the model. The historical artifact is available for inspection." };
  }
  if (id === "novel_schedule_fatigue_tax") {
    return { lead: "Under review", leadLabel: "ORtg effect withheld", denominator: `${count(results.length)} team-seasons with published schedule counts`, verdict: "under-review", result: "The claimed ORtg tax uses a scoring-margin contrast as its anchor. The ORtg effect requires recomputation before it can be reported.", limitation: "Historical source artifact is available for inspection. Its separate per-36 composite remains raw descriptive data." };
  }
  if (id === "novel_rest_asymmetry") {
    const panels = record(artifact.panels);
    const contrast = rows(panels.contrast_vs_equal_rest).find((item) => item.cell === "home +2 or more") || {};
    const equal = rows(record(panels.rest_differential).cells).find((item) => item.cell === "equal") || {};
    return { lead: number(contrast.delta_vs_equal), leadLabel: "home win-rate difference with at least two extra rest days versus equal rest", denominator: `${count(contrast.n_games)} games with at least two extra home rest days versus ${count(equal.n_games)} equal-rest games`, interval: interval(contrast.ci95), verdict: artifactVerdict(artifact), result: first(artifact.verdict, headline), limitation: fallback };
  }
  if (id === "novel_starter_rest_absorption") {
    const restBuckets = record(record(artifact.panels).rest_buckets);
    const buckets = rows(restBuckets.cells).filter((item) => ["4", "5", "6 or more"].includes(text(item.cell)));
    return { lead: buckets.map((item) => number(item.win_frequency)).join(" / "), leadLabel: "win frequency: 4 / 5 / 6+ days rest", denominator: `${count(restBuckets.n_starts)} MLB team-starts`, interval: buckets.map((item) => interval(item.ci95)).filter(Boolean).join("; "), verdict: artifactVerdict(artifact), result: first(artifact.verdict, headline), limitation: fallback };
  }
  if (id === "novel_pitch_repeat_excess") {
    const panels = record(artifact.panels);
    const overall = rows(record(panels.overall).cells)[0] || {};
    const claims = rows(artifact.preregistered_claims);
    const confirmed = claims.filter((item) => text(item.verdict).toUpperCase() === "CONFIRMED");
    const contradicted = claims.filter((item) => text(item.verdict).toUpperCase() === "CONTRADICTED");
    const recognized = claims.length > 0 && claims.every(hasClaimText) && confirmed.length + contradicted.length === claims.length;
    const verdict: CardVerdict = !recognized ? "descriptive" : confirmed.length && contradicted.length ? "mixed" : confirmed.length ? "confirmed" : "contradicted";
    const result = recognized
      ? `Directions tested: ${[confirmed.length ? `${confirmed.length} confirmed` : "", contradicted.length ? `${contradicted.length} contradicted` : ""].filter(Boolean).join("; ")}. ${[confirmed.length ? claimSummary("confirmed", confirmed) : "", contradicted.length ? claimSummary("contradicted", contradicted) : ""].filter(Boolean).join(" ")}`
      : sentence(first(artifact.verdict, headline));
    return { lead: number(overall.excess), leadLabel: "repeat-pitch excess", denominator: `${count(overall.n_pairs)} adjacent pitch pairs`, interval: interval(overall.ci95), verdict, result, limitation: fallback };
  }
  return { lead: "", leadLabel: "", denominator: "", verdict: artifactVerdict(artifact), result: sentence(headline), limitation: fallback };
}
