// Topics of the prepared answers: counts for the coverage chart and one sample answer per topic.
// Pure functions over the corpus; every figure is a count of its entries.
import type { AskEntry, AskStatus } from "./askSearch";
import { artifactUrl, describeDate, isMonthDate } from "./artifactProvenance";

const TOPICS: Array<[key: string, label: string]> = [
  ["calibration-market", "Calibration and the market"],
  ["system-honesty", "How the project grades itself"],
  ["methodology", "Method"],
  ["novel-stats", "Experimental statistics"],
  ["comparisons", "Comparisons"],
  ["players-teams", "Questions about players and teams"],
  ["football-tracking", "Football tracking"],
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
export type AskCount = { label: string; count: number };
export type AskCoverage = { total: number; topics: AskTopic[]; statuses: Record<AskStatus, number>; undated: number; months: AskCount[]; sports: AskCount[] };
const SPORTS: Array<[tag: string, label: string]> = [["nba", "NBA"], ["mlb", "MLB"], ["soccer", "Soccer"], ["tennis", "Tennis"]];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}(?:$|[T ]\d)/; // a span ("2026-06-09 to 2026-07-18") is not a day
const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function sourceMonths(entries: AskEntry[]): AskCount[] {
  const counts = new Map<string, number>();
  for (const { a } of entries) if (a.as_of && ISO_DAY.test(a.as_of)) counts.set(a.as_of.slice(0, 7), (counts.get(a.as_of.slice(0, 7)) || 0) + 1);
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ label: MONTH.format(new Date(`${month}-01T00:00:00Z`)), count }));
}

function sportCounts(entries: AskEntry[]): AskCount[] {
  const tagged = entries.map(entry => new Set(entry.tags.map(tag => tag.toLowerCase().trim())));
  return [...SPORTS.map(([tag, label]) => ({ label, count: tagged.filter(tags => tags.has(tag)).length })),
    { label: "No sport label", count: tagged.filter(tags => !SPORTS.some(([tag]) => tags.has(tag))).length }].filter(row => row.count > 0);
}

export function answerDate(entry: AskEntry): string {
  const date = entry.a.as_of === "unknown" ? undefined : entry.a.as_of;
  // A season or a span ("2023-24 to 2025-26") is a published period, not a missing date.
  return describeDate(date, date && !ISO_DAY.test(date) && !isMonthDate(date) ? "window" : entry.a.date_kind ?? "source");
}

/** The published copy of an answer's source: the site's JSON, or the document in the repository. */
export function answerSourceUrl(source: string): string | null {
  const published = artifactUrl(source);
  if (published) return published;
  const inSite = /^webapp\/public(\/data\/[\w/.-]+\.json)$/.exec(source);
  if (inSite) return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${inSite[1]}`;
  return /^docs\/[\w/.-]+\.md$/.test(source) ? `https://github.com/neeljshah/court-vision/blob/master/${source}` : null;
}

/** Answer text for a card: a machine time stamp is cut to its date, nothing else changes. */
export const plainDates = (text: string): string => text.replace(/\b(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?/g, "$1");

/** Bar widths in percent. One count far above the rest is cut short, so that the others can be compared. */
export function barScale(counts: number[]): { width: (count: number) => number; cutAt: number | null; times: number } {
  const [top = 0, second = 0] = [...counts].sort((a, b) => b - a);
  const cut = second > 0 && top > 4 * second, full = cut ? second / .6 : top || 1;
  return { width: count => Math.min(100, Math.max(count / full * 100, .6)), cutAt: cut ? top : null, times: top / full };
}

// The sample card opens a topic: the first answer that is short and free of field names such as gd_l10.
const readable = ({ a }: AskEntry) => a.answer.length <= 700 && !/\b[a-z]+_[a-z0-9_]+\b/.test(a.answer);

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
    total: entries.length, statuses, months: sourceMonths(entries), sports: sportCounts(entries),
    undated: entries.filter(entry => answerDate(entry) === "Date not published.").length,
    topics: keys.map(key => ({ key, label: known.get(key) || key, count: groups.get(key)!.length, sample: groups.get(key)!.find(readable) || groups.get(key)![0] })),
  };
}
