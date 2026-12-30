// verify.server.ts -- build-time data of /verify/. The page shows what
// scripts/platformkit/eval_gate/verify_public.py prints, from the same four files that script reads:
// the published forecasts, their data card, CANONICAL_FIGURES.json and the README results table.
// The two scores, the gap and the checksum are computed again here from the published file; the
// interval is the one the scorer saved on the data card. Anything missing THROWS (build stops).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { figure } from "@/lib/canonicalFigures.server";
import { readDoc, rewriteLinks } from "@/lib/docsPages.server";
import type { IntervalRow } from "./IntervalRows";

const ROOT = join(process.cwd(), "..");
export const SCRIPT = "scripts/platformkit/eval_gate/verify_public.py";
export const HOLDOUT = "docs/evidence/pregame_vs_close/soccer_ou25_holdout.csv";
export const CARD = "docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md";
const KEY = "soccer_ou25_pregame_vs_close";
const ROW = "Soccer over/under 2.5";

type Saved = {
  n: number; model_brier: number; close_brier: number; gap: number; ci95: [number, number];
};
export type Match = { date: string; model: number; close: number; y: number };
export type CheckRow = { label: string; printed: string; stated: string; equal: boolean; meaning: string };

const need = <T,>(v: T | null | undefined, what: string): T => {
  if (v == null) throw new Error(`verify page: ${what} not found`);
  return v;
};

export function parseHoldout(csv: string): Match[] {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  if (head !== "date_utc,match_id,p_model,p_close_devig,devig_method,y") throw new Error(`verify page: unexpected columns in ${HOLDOUT}`);
  return lines.map((l) => {
    const c = l.split(",");
    const m = { date: c[0], model: Number(c[2]), close: Number(c[3]), y: Number(c[5]) };
    if (c.length !== 6 || ![m.model, m.close, m.y].every(Number.isFinite)) throw new Error(`verify page: bad row in ${HOLDOUT}: ${l}`);
    return m;
  });
}

const clip = (p: number) => Math.min(1 - 1e-6, Math.max(1e-6, p));
const loss = (p: number, y: number) => (clip(p) - y) ** 2;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

export function score(rows: Match[]) {
  const diff = rows.map((r) => loss(r.model, r.y) - loss(r.close, r.y));
  const gap = mean(diff);
  // One match is one independent case; 1.96 is the normal value for a 95% interval.
  const half = 1.96 * Math.sqrt(diff.reduce((a, d) => a + (d - gap) ** 2, 0) / (diff.length - 1) / diff.length);
  return { n: rows.length, model: mean(rows.map((r) => loss(r.model, r.y))), close: mean(rows.map((r) => loss(r.close, r.y))), gap, lo: gap - half, hi: gap + half };
}

export function byYear(rows: Match[]): IntervalRow[] {
  return [...new Set(rows.map((r) => r.date.slice(0, 4)))].sort().map((y) => {
    const s = score(rows.filter((r) => r.date.startsWith(y)));
    return { label: y, n: s.n, gap: s.gap, lo: s.lo, hi: s.hi, note: s.lo > 0 ? "model worse" : s.hi < 0 ? "model better" : "cannot tell, the bar includes zero" };
  });
}

/** Body rows of the README results table, emphasis removed (readme_rows in the script). */
export function readmeRows(md: string): string[][] {
  const section = (md.split("\n## Results")[1] ?? "").split("\n## ")[0];
  return section.split("\n").filter((l) => l.startsWith("|")).slice(2)
    .map((l) => l.replace(/^\||\|\s*$/g, "").split("|").map((c) => c.trim().replace(/\*/g, "")));
}

/** Do cells 1 to 4 of a README row show the stated figures? Cell by cell, as in the script: a row with
 * the model and the close swapped holds the same figures and must fail. */
export function readmeShows(cells: string[], s: { n: number; model: number; close: number; gap: number; ci95: readonly number[] }): boolean {
  const sign = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);
  const want = [s.n.toLocaleString("en-US"), s.model.toFixed(4), `close ${s.close.toFixed(4)}`, `${sign(s.gap)} (${sign(s.ci95[0])} to ${sign(s.ci95[1])})`];
  return want.every((w, i) => cells[i + 1] === w);
}

/** The paragraph on the soccer row's fault: the README's, or the FAQ's if the README drops it. */
export function knownFault(readme: string, faq: string): string {
  const at = /^\*\*Known fault in the soccer row[\s\S]*?(?=\n\n)/m.exec(readme);
  if (at) return rewriteLinks(at[0], "README.md").replace(/\n/g, " ");
  return rewriteLinks(need(/^One caution:[\s\S]*?(?=\n\n)/m.exec(faq), "the soccer row's known fault")[0], "docs/FAQ.md").replace(/\n/g, " ");
}

export function loadVerify() {
  const read = (p: string) => readFileSync(join(ROOT, p), "utf-8").replace(/\r\n/g, "\n");
  const stated = need(figure(KEY), KEY);
  const [sLo, sHi] = need(stated.ci95, `${KEY} ci95`);
  const [sN, sModel, sClose, sGap] = [need(stated.n, "n"), need(stated.model, "model"), need(stated.close, "close"), need(stated.gap, "gap")];
  const card = read(CARD);
  const saved = JSON.parse(need(/```json\n([\s\S]*?)```/.exec(card), "the scorer output on the data card")[1]) as Saved;
  const csv = read(HOLDOUT);
  const matches = parseHoldout(csv);
  const now = score(matches);
  for (const [got, want] of [[now.n, saved.n], [now.model, saved.model_brier], [now.close, saved.close_brier], [now.gap, saved.gap]]) {
    if (Math.abs(got - want) > 1e-9) throw new Error(`verify page: ${HOLDOUT} scores ${got}, its card says ${want}`);
  }
  const tolerance = Number(need(/^TOLERANCE = ([\d.]+)/m.exec(read(SCRIPT)), "TOLERANCE")[1]);
  const sameFile = createHash("sha256").update(csv).digest("hex") === /CSV sha256: ([0-9a-f]{64})/.exec(card)?.[1];
  const readme = readDoc("README.md");
  const table = readmeRows(readme);
  const mine = table.filter((r) => r[0].startsWith(ROW));
  const others = table.filter((r) => !r[0].startsWith(ROW)).map((r) => r[0]);
  const inReadme = mine.length === 1 && readmeShows(mine[0], { n: sN, model: sModel, close: sClose, gap: sGap, ci95: [sLo, sHi] });
  const num = (label: string, got: number, want: number, meaning: string): CheckRow =>
    ({ label, printed: got.toFixed(8), stated: want.toFixed(4), equal: Math.abs(got - want) <= tolerance + 1e-12, meaning });
  const rows: CheckRow[] = [
    { label: "games", printed: String(now.n), stated: String(sN), equal: now.n === sN, meaning: "How many matches were scored. A different count means a different file." },
    num("model Brier", now.model, sModel, "The mean squared error of my forecasts. Lower is better."),
    num("close Brier", now.close, sClose, "The same score for the closing price, with the bookmaker's margin removed."),
    num("gap (model - close)", now.gap, sGap, "My score minus the market's. Above zero means my model is worse."),
    num("95% interval, low", saved.ci95[0], sLo, "The low end of the range the gap could plausibly have."),
    num("95% interval, high", saved.ci95[1], sHi, "The high end. When both ends are above zero, the model trails the close."),
    { label: "holdout SHA-256", printed: sameFile ? "match" : "no match", stated: "card", equal: sameFile, meaning: "The file of forecasts is the one its data card describes (line endings aside)." },
    { label: "README row", printed: inReadme ? "match" : "no match", stated: "figures", equal: inReadme, meaning: "The front page of the repository shows these same figures." },
  ];
  const ok = rows.every((r) => r.equal);
  const dates = matches.map((m) => m.date).sort();
  // The README's own sample of the last line of check_all.py (the committed report file is an older run).
  const run = /^total (\d+)\s+pass (\d+)\s+fail (\d+)\s+no_check (\d+)/m.exec(readme);
  return {
    rows, others, ok, tolerance, years: byYear(matches), first: dates[0], last: dates[dates.length - 1], n: now.n,
    summary: `VERIFY: ${ok ? 1 : 0} recomputed and equal, ${others.length} not recomputable, ${ok ? 0 : 1} different`,
    fault: knownFault(readme, readDoc("docs/FAQ.md")), asOf: stated.as_of,
    saved: run ? { total: Number(run[1]), pass: Number(run[2]), fail: Number(run[3]), none: Number(run[4]) } : null,
  };
}
