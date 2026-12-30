import { readFileSync } from "node:fs";
import { join } from "node:path";

export type ForecasterArm = {
  sport: string;
  n: number | null;
  observed_on: string | null;
  static_brier: number | null;
  score_only_brier: number | null;
  combined_brier: number | null;
  mechanical_share: string | null;
  model_prior_share: string | null;
};

export type ForecasterArms = {
  as_of: string | null;
  measurement: { identity: string } | null;
  arms: ForecasterArm[];
  sources: Array<{ path: string; role: string }>;
};

const EMPTY: ForecasterArms = {
  as_of: null,
  measurement: null,
  arms: [],
  sources: [],
};

/** One sport of the stricter re-run; ratingShare is the part of the improvement the pregame rating adds. */
export type RerunRow = {
  sport: string; staticBrier: number; scoreOnlyBrier: number; combinedBrier: number;
  games: number; ratingShare: number; ratingShareCi: [number, number];
};

export const RERUN_PATH = "docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md";

/** Reads the metric table and the two share intervals of the re-run record; a changed layout gives []. */
export function parseRerun(markdown: string): RerunRow[] {
  const intervals = markdown.match(/share interval is \[([\d.]+), ([\d.]+)\] for NBA and \[([\d.]+), ([\d.]+)\] for MLB/);
  if (!intervals) return [];
  const ci: Record<string, [number, number]> = {
    NBA: [Number(intervals[1]), Number(intervals[2])],
    MLB: [Number(intervals[3]), Number(intervals[4])],
  };
  return markdown.split(/\r?\n/).flatMap((line) => {
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length !== 8 || !ci[cells[0]]) return [];
    const [staticBrier, scoreOnlyBrier, combinedBrier, , scoreShare, , games] = cells.slice(1).map(Number);
    if (![staticBrier, scoreOnlyBrier, combinedBrier, scoreShare, games].every(Number.isFinite)) return [];
    return [{ sport: cells[0], staticBrier, scoreOnlyBrier, combinedBrier, games, ratingShare: 1 - scoreShare, ratingShareCi: ci[cells[0]] }];
  });
}

export function loadRerun(): RerunRow[] {
  try {
    return parseRerun(readFileSync(join(process.cwd(), "..", RERUN_PATH), "utf8"));
  } catch {
    return [];
  }
}

/** Reads the public artifact used by the static Forecaster export. */
export function loadForecasterArms(): ForecasterArms {
  try {
    const artifact = join(process.cwd(), "public", "data", "forecaster", "forecaster-arms.json");
    return JSON.parse(readFileSync(artifact, "utf8")) as ForecasterArms;
  } catch {
    return EMPTY;
  }
}
