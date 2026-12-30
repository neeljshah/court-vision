// interval-chart.test.tsx -- the /receipts/ chart draws every row that has a market number,
// once, with the ledger's sign, and never counts a row under the floor as a finding.
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import receipts from "@/public/receipts.json";
import { groupFinding, scaleGroups } from "@/components/depth/IntervalGroup";
import { IntervalChart, intervalRows } from "../IntervalChart";
import { CELL_FLOOR } from "../ledger";

const row = (n: number, lo: number, hi: number) => ({ label: "x", n, delta: (lo + hi) / 2, lo, hi, index: 0 });

describe("receipts interval chart", () => {
  it("draws every compared row once", () => {
    const drawn = [...intervalRows(receipts.rows, "Brier"), ...intervalRows(receipts.rows, "CRPS")].map((r) => r.index).sort((a, b) => a - b);
    expect(drawn).toEqual(receipts.rows.flatMap((r, i) => (r.delta_ci === "n/a" ? [] : [i])));
    render(<IntervalChart rows={receipts.rows} />);
    const items = ["Brier", "CRPS"].flatMap((m) => within(screen.getByTestId(`intervals-${m}`)).getAllByRole("listitem"));
    expect(items).toHaveLength(drawn.length);
  });

  it("both captions say the in-game corpus failed its check and was not re-run", () => {
    render(<IntervalChart rows={receipts.rows} />);
    for (const m of ["Brier", "CRPS"]) expect(screen.getByTestId(`intervals-${m}`).querySelector("figcaption")!.textContent).toMatch(/failed the project's join-integrity check, and they were not re-run/);
  });

  it("keeps the ledger sign: positive means the model was worse", () => {
    const q1 = intervalRows(receipts.rows, "Brier").find((r) => r.label === "nba, end q1")!;
    expect(q1.delta).toBeGreaterThan(0);
    expect(q1.lo).toBeLessThan(q1.delta);
    expect(q1.hi).toBeGreaterThan(q1.delta);
  });

  it("gives narrow intervals their own scale, and loses no row", () => {
    expect(scaleGroups([row(40, -1, 6), row(40, -0.1, 0.2), row(40, 1, 5)]).map((g) => g.map((r) => r.hi))).toEqual([[0.2], [6, 5]]);
    expect(scaleGroups([row(40, -1, 6), row(40, 1, 5)])).toHaveLength(1);
  });

  it("a small sample is called small, whatever its interval", () => {
    expect(groupFinding([row(CELL_FLOOR - 1, -2, -1), row(CELL_FLOOR, -1, 1), row(CELL_FLOOR, 1, 2)]))
      .toBe(`1 of 3 rows cannot tell the model from the market; the market did better in 1; 1 has fewer than ${CELL_FLOOR} games`);
  });
});
