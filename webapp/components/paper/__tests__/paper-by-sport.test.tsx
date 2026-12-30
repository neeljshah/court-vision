// paper-by-sport.test.tsx -- the per-sport counts add up to the listed fills.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import trail from "@/public/demo-data/api_paper_trail_limit_400.json";
import type { PaperTrailRow } from "@/lib/p5api";
import { PaperBySport, countBySport } from "../PaperBySport";

describe("PaperBySport", () => {
  it("every listed fill is counted once", () => {
    const rows = trail.trail as unknown as PaperTrailRow[];
    const sports = countBySport(rows);
    expect(sports.reduce((a, s) => a + s.fills, 0)).toBe(rows.length);
    expect(sports.reduce((a, s) => a + s.right + s.wrong, 0)).toBe(rows.filter((r) => r.graded).length);
    for (const s of sports) expect(s.right + s.wrong + s.none).toBe(s.fills);
    render(<PaperBySport rows={rows} />);
    expect(screen.getByTestId("paper-by-sport").querySelectorAll("tbody tr")).toHaveLength(sports.length);
  });
});
