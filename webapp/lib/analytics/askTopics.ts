// Topics of the prepared answers: counts for the coverage chart and one sample answer per topic.
// Pure functions over the corpus; every figure is a count of its entries.
import type { AskEntry, AskStatus } from "./askSearch";
import { artifactUrl, describeDate } from "./artifactProvenance";

const TOPICS: Array<[key: string, label: string]> = [
  ["calibration-market", "Calibration and the market"],
  ["system-honesty", "How the project grades itself"],
  ["methodology", "Method"],
  ["novel-stats", "Experimental statistics"],
  ["comparisons", "Comparisons"],
  ["players-teams", "Questions about players and teams"],
  ["product-tour", "Finding your way around"],
  ["no_data_honest", "Questions it cannot answer"],
  ["public-entity-profile", "Player, team and pitch profiles"],
  ["public-soccer-clean-sheets", "Soccer clean sheets"],
  ["public-analytics-module", "Analysis files"],
  ["public-derived-analysis", "Derived analyses"],
  ["public-paper", "Working papers"],
  ["public-explainer", "Explainers"],
  ["public-inspector", "Inspectors"],
];
export const STATUS_LABEL: Record<AskStatus, string> = {
  ok: "Answered from a file", no_data: "No data, and it says so", refused: "Declined: not advice",
};
export type AskTopic = { key: string; label: string; count: number; sample: AskEntry };
export type AskCoverage = { total: number; topics: AskTopic[]; statuses: Record<AskStatus, number>; undated: number };

export function answerDate(entry: AskEntry): string {
  return describeDate(entry.a.as_of === "unknown" ? undefined : entry.a.as_of, entry.a.date_kind ?? "source");
}

/** The published copy of an answer's source: the site's JSON, or the document in the repository. */
export function answerSourceUrl(source: string): string | null {
  const published = artifactUrl(source);
  if (published) return published;
  const inSite = /^webapp\/public(\/data\/[\w/.-]+\.json)$/.exec(source);
  if (inSite) return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${inSite[1]}`;
  return /^docs\/[\w/.-]+\.md$/.test(source) ? `https://github.com/neeljshah/court-vision/blob/master/${source}` : null;
}

export function askCoverage(entries: AskEntry[]): AskCoverage {
  const groups = new Map<string, AskEntry[]>();
  const statuses: Record<AskStatus, number> = { ok: 0, no_data: 0, refused: 0 };
  for (const entry of entries) {
    if (!groups.has(entry.bucket)) groups.set(entry.bucket, []);
    groups.get(entry.bucket)!.push(entry);
    statuses[entry.a.status] += 1;
  }
  const known = new Map(TOPICS);
  const keys = [...TOPICS.map(([key]) => key).filter(key => groups.has(key)), ...[...groups.keys()].filter(key => !known.has(key))];
  return {
    total: entries.length, statuses,
    undated: entries.filter(entry => answerDate(entry) === "Date not published.").length,
    topics: keys.map(key => ({ key, label: known.get(key) || key, count: groups.get(key)!.length, sample: groups.get(key)![0] })),
  };
}
