export interface ClaimHistoryRun {
  verdict: string;
  status: string;
  runTs: string | null;
  corpus: string | null;
  n: number | null;
  effect: number | null;
}

export interface ClaimHistoryFamily {
  sport: string;
  hypothesis: string;
  currentStatus: string;
  verdictSequence: string[];
  history: ClaimHistoryRun[];
  flipped: boolean;
}

export interface ClaimHistoryLedger {
  families: ClaimHistoryFamily[];
  flippedFamilies: ClaimHistoryFamily[];
  runCount: number;
  undatedRunCount: number;
  asOf: string | null;
  byStatus: Record<string, number>;
}

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function runFrom(value: unknown): ClaimHistoryRun | null {
  const source = record(value);
  const verdict = text(source?.verdict);
  const status = text(source?.status);
  if (!verdict || !status) return null;
  return {
    verdict,
    status,
    runTs: text(source?.run_ts),
    corpus: text(source?.corpus),
    n: finite(source?.n),
    effect: finite(source?.effect),
  };
}

function familyFrom(value: unknown): ClaimHistoryFamily | null {
  const source = record(value);
  const sport = text(source?.sport);
  const hypothesis = text(source?.hypothesis);
  const currentStatus = text(source?.current_status);
  if (!sport || !hypothesis || !currentStatus || !Array.isArray(source?.history)) return null;
  const history = source.history.flatMap(item => {
    const parsed = runFrom(item);
    return parsed ? [parsed] : [];
  });
  if (!history.length) return null;
  const verdictSequence = Array.isArray(source.verdict_sequence)
    ? source.verdict_sequence.flatMap(item => {
      const verdict = text(item);
      return verdict ? [verdict] : [];
    })
    : history.map(run => run.verdict);
  return { sport, hypothesis, currentStatus, verdictSequence, history, flipped: source.flipped === true };
}

/** Builds the source-ordered rerun ledger; entries are deliberately never date-sorted. */
export function buildClaimHistory(value: unknown): ClaimHistoryLedger {
  const source = record(value);
  const families = Array.isArray(source?.families) ? source.families.flatMap(item => {
    const parsed = familyFrom(item);
    return parsed ? [parsed] : [];
  }) : [];
  const runs = families.flatMap(family => family.history);
  const summary = record(source?.summary);
  const publishedStatuses = record(summary?.by_status);
  const byStatus = Object.fromEntries(Object.entries(publishedStatuses || {}).flatMap(([key, item]) => {
    const count = finite(item);
    return count === null || count < 0 ? [] : [[key, Math.trunc(count)]];
  }));
  return {
    families,
    flippedFamilies: families.filter(family => family.flipped),
    runCount: runs.length,
    undatedRunCount: runs.filter(run => run.runTs === null).length,
    asOf: text(source?.as_of),
    byStatus,
  };
}

/** Stable document id shared by the server-rendered flip links and client ledger. */
export function claimFamilyId(family: Pick<ClaimHistoryFamily, "sport" | "hypothesis">): string {
  return `claim-family-${encodeURIComponent(family.sport)}-${encodeURIComponent(family.hypothesis)}`;
}

// Plain words for the short forms in claim names. A form whose meaning the published files do not state stays as written.
const PLAIN: Record<string, string> = {
  boxdetail: "box score:", ast: "assists", pts: "points", tov: "turnover", dreb: "defensive rebounds", offrtg: "offensive rating",
  ft: "free-throw", b2b: "back-to-back", "3in3d": "two or more outings in the last three days", dayafter: "day-after", "14d": "14-day",
  q1: "first quarter", q2: "second quarter", q3: "third quarter", q4: "fourth quarter", h1: "first half", h2: "second half",
  x: "by", tto: "times through the order", velo: "velocity", xbh: "extra-base hit", gb: "ground-ball", babip: "BABIP", hr: "home-run", bb: "walks", oaa: "outs above average", milb: "minor-league",
  xg: "expected goals", ppda: "PPDA", gk: "goalkeeper", sot: "shots on target", setpiece: "set-piece", openplay: "open-play",
  bp: "break point", h2h: "head-to-head", kmh: "km/h", pooled3season: "three seasons pooled", orig: "original",
};
const SAMPLE: Record<string, string> = {
  combined: "combined sample", h1: "first half of the sample", h2: "second half of the sample",
  split_A: "sample half A", split_B: "sample half B", split_competition_A: "competition group A", split_competition_B: "competition group B",
};
const plainWords = (code: string): string => code.split("_").map(word => PLAIN[word] ?? word).join(" ");

/** A claim's name in plain words. The part after "__" names the sample it was tested on. */
export function claimFamilyLabel(family: Pick<ClaimHistoryFamily, "hypothesis">): string {
  const [name, ...sample] = family.hypothesis.split("__");
  return plainWords(name) + sample.map(part => ` (${SAMPLE[part] ?? part.replaceAll("_", " ")})`).join("");
}

/** Returns only flip links that resolve to a rendered family in this ledger. */
export function flipDestinations(ledger: ClaimHistoryLedger): ClaimHistoryFamily[] {
  const familyKeys = new Set(ledger.families.map(family => `${family.sport}|${family.hypothesis}`));
  return ledger.flippedFamilies.filter(family => familyKeys.has(`${family.sport}|${family.hypothesis}`));
}
