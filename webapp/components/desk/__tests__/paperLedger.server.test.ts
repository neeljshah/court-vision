// paperLedger.server.test.ts -- the ledger reader counts each night once, sorts by date,
// and throws on a row whose counts do not add up.
import { describe, expect, it } from "vitest";
import { loadPaperLedger, parseLedger } from "../paperLedger.server";

const row = (date: string, fills: number, settled: number, written_at = "a") =>
  JSON.stringify({ date, fills, settled_fills: settled, unsettled_fills: fills - settled, written_at, result_cents: "5.00" });

describe("parseLedger", () => {
  it("sorts nights and keeps the later write of a night written twice", () => {
    const got = parseLedger([row("2026-10-22", 12, 0, "1"), row("2026-10-03", 6, 1), row("2026-10-22", 12, 9, "2"), ""].join("\n"));
    expect(got).toEqual([
      { date: "2026-10-03", fills: 6, settled: 1, unsettled: 5 },
      { date: "2026-10-22", fills: 12, settled: 9, unsettled: 3 },
    ]);
  });

  it("throws on counts that do not add up, and returns null for a missing file", () => {
    expect(() => parseLedger(row("2026-10-03", 6, 1).replace('"fills":6', '"fills":7'))).toThrow(/malformed row/);
    expect(loadPaperLedger("no-such-ledger.jsonl")).toBeNull();
  });

  it("reads the published ledger", () => {
    expect(loadPaperLedger()!.length).toBeGreaterThan(0);
  });
});
