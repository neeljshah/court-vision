import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ExpectedError, expectedRows } from "./ExpectedError";

const read = (id: string) => JSON.parse(readFileSync(join(process.cwd(), `public/data/showcase/${id}.json`), "utf8")).sports.mlb;
type Segment = { time_bucket: string; prob_bucket: string; n: number; mean_abs_residual: number };
type Bucket = { time_bucket: string; prob_bucket: string; source: string; n: number; mean_p: number; mean_y: number };

describe("ExpectedError", () => {
  it("joins all 13 MLB cells on phase and band, with the same forecasts in both files", () => {
    const segments: Segment[] = read("residual_anatomy").segments;
    const buckets: Bucket[] = read("state_conditioned_calibration").buckets;
    const rows = expectedRows();
    expect(rows).toHaveLength(13);
    expect(segments).toHaveLength(13);
    for (const row of rows) {
      const segment = segments.find((item) => item.time_bucket === row.phase && item.prob_bucket === row.band)!;
      const bucket = buckets.find((item) => item.source === "model" && item.time_bucket === row.phase && item.prob_bucket === row.band)!;
      expect(row.n).toBe(segment.n);
      expect(bucket.n).toBe(segment.n);
      expect(row.found).toBe(segment.mean_abs_residual);
      expect(row.expected).toBeCloseTo(2 * bucket.mean_p * (1 - bucket.mean_p), 10);
      // a band is 0.2 wide, so its forecasts cannot vary by more than this
      expect(row.spread).toBeGreaterThan(0);
      expect(row.spread).toBeLessThanOrEqual(0.02);
    }
    expect(rows.map((row) => row.phase.split("(")[0])).toEqual([...Array(3).fill("early"), ...Array(5).fill("mid"), ...Array(5).fill("late")]);
  });

  it("matches the check values and prints the finding and the limits", () => {
    const cell = (phase: string, band: string) => { const row = expectedRows().find((item) => item.phase.startsWith(phase) && item.band === band)!; return [row.found.toFixed(3), row.expected.toFixed(3)]; };
    expect(cell("mid", ".8-1")).toEqual(["0.172", "0.254"]);
    expect(cell("early", ".4-.6")).toEqual(["0.489", "0.500"]);
    const { container } = render(<ExpectedError />);
    expect(container.querySelector('[data-row="mid(inn4-6)-.8-1"]')).toHaveTextContent("Found 0.172If exactly right 0.254");
    expect(container.querySelector("#expected-error-title")).toHaveTextContent("in 13 of 13 cells, and in 9 of them by more than averaging can explain");
    expect(container).toHaveTextContent("in 9 of the 13 cells the difference is larger than that can explain");
    // counted here from the source file: results further from 50% than the forecast, on the forecast's own side
    const cells: Bucket[] = read("state_conditioned_calibration").buckets.filter((item: Bucket) => item.source === "model" && expectedRows().some((row) => row.phase === item.time_bucket && row.band === item.prob_bucket));
    const oneSided = cells.filter((item) => (item.mean_p - 0.5) * (item.mean_y - item.mean_p) > 0).length;
    expect([oneSided, cells.length]).toEqual([10, 13]);
    expect(container).toHaveTextContent(`In ${oneSided} of the 13 cells the results were more one-sided than the forecast said, so the forecast was too cautious there. The other ${13 - oneSided} do not show that`);
    expect(container).toHaveTextContent("Soccer is left out: a draw has no place in this formula.");
  });
});
