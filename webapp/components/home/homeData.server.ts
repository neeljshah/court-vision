// homeData.server.ts -- build-time reads for the home page's lower blocks: the counts beside the
// three first pages and the newest month of CHANGELOG.md. Nothing here is typed by hand.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadArtifact } from "@/lib/showcase.server";

const WEBAPP = process.cwd();

export type Change = { date: string; title: string; text: string };

const plain = (md: string) =>
  md.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim();

/** Entries of the newest month: release headings, and [Unreleased] bullets dated by their own
 *  (YYYY-MM-DD) or else by the last date in the "### " heading above them. */
export function parseChanges(md: string): Change[] {
  const text = md.replace(/\r\n/g, "\n").replace(/\n {2,}(?=[^\s-])/g, " "); // unwrap bullets
  const out: Change[] = [];
  const unreleased = /^## \[Unreleased\]\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text)?.[1] ?? "";
  let headingDate: string | undefined;
  for (const [, heading, title, rest] of unreleased.matchAll(/^(?:### (.*)|- \*\*(.+?)\*\*(.*))$/gm)) {
    if (heading !== undefined) { headingDate = heading.match(/\d{4}-\d{2}-\d{2}/g)?.pop(); continue; }
    const date = /\((\d{4}-\d{2}-\d{2})\)/.exec(title + rest)?.[1] ?? headingDate;
    if (!date) continue;
    const drop = (s: string) => plain(s.replace(/\s*\(\d{4}-\d{2}-\d{2}\)/, "")).replace(/^:\s*|:$/g, "");
    out.push({ date, title: drop(title), text: drop(rest) });
  }
  for (const [, version, date, title] of text.matchAll(/^## \[(\d[^\]]*)\] - (\d{4}-\d{2}-\d{2}) -- (.+)$/gm)) {
    out.push({ date, title: plain(title), text: `Release ${version}.` });
  }
  out.sort((a, b) => b.date.localeCompare(a.date));
  return out.filter((c) => c.date.slice(0, 7) === out[0].date.slice(0, 7));
}

export const loadChanges = (): Change[] => parseChanges(readFileSync(join(WEBAPP, "..", "CHANGELOG.md"), "utf-8"));

export type TourCounts = { positions: number; seconds: number; receipts: number; tests: number };

export function tourCounts(): TourCounts {
  const csv = readFileSync(join(WEBAPP, "public/soccer-tracking/sample_output.csv"), "utf-8").trim().split(/\r?\n/).slice(1);
  const at = csv.map((l) => Number(l.split(",")[0]));
  const receipts = JSON.parse(readFileSync(join(WEBAPP, "public/receipts.json"), "utf-8")) as { rows: unknown[] };
  const ideas = loadArtifact("mechanism_survival") as { overall?: { n: number } } | null;
  const c = {
    positions: csv.length,
    seconds: Math.round(Math.max(...at) - Math.min(...at)),
    receipts: receipts.rows.length,
    tests: ideas?.overall?.n ?? NaN,
  };
  for (const [k, v] of Object.entries(c)) if (!Number.isFinite(v) || v <= 0) throw new Error(`tourCounts: no ${k} count`);
  return c;
}
