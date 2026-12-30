// paperLedger.server.ts -- build-time read of the published paper ledger
// (docs/evidence/forward/paper_result/LEDGER.jsonl), one row per night. The desk export
// (desk/latest.json) stops at an older ledger night than this file, so the plain summary
// and the "later nights" sentences count from here. A missing file returns null; a
// malformed row THROWS, so the build fails instead of printing a wrong count.
// PAPER ONLY: counts of simulated fills. The settlement sums in the file are never read.

import { readFileSync } from "node:fs";
import { join } from "node:path";

export const LEDGER_REL = "docs/evidence/forward/paper_result/LEDGER.jsonl";

export type LedgerNight = { date: string; fills: number; settled: number; unsettled: number };

export function parseLedger(text: string): LedgerNight[] {
  const byDate = new Map<string, LedgerNight & { written: string }>();
  for (const line of text.split(/\r?\n/).filter((l) => l.trim())) {
    const r = JSON.parse(line) as Record<string, unknown>;
    const [date, fills, settled, unsettled] = [r.date, r.fills, r.settled_fills, r.unsettled_fills];
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)
      || ![fills, settled, unsettled].every((v) => Number.isInteger(v))
      || (settled as number) + (unsettled as number) !== fills) {
      throw new Error(`${LEDGER_REL}: malformed row ${line.slice(0, 200)}`);
    }
    // A night written twice counts once: the later write stands.
    const written = String(r.written_at ?? "");
    if ((byDate.get(date)?.written ?? "") <= written) {
      byDate.set(date, { date, fills: fills as number, settled: settled as number, unsettled: unsettled as number, written });
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
    .map(({ date, fills, settled, unsettled }) => ({ date, fills, settled, unsettled }));
}

export function loadPaperLedger(file = join(process.cwd(), "..", LEDGER_REL)): LedgerNight[] | null {
  let text: string;
  try {
    text = readFileSync(file, "utf-8");
  } catch {
    return null;
  }
  return parseLedger(text);
}
