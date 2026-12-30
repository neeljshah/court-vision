import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadClaimHistory } from "@/lib/analytics/claimHistory.server";
import { median, SampleSizes, sampleSizes, stackDots } from "./SampleSizes";

const ledger = loadClaimHistory();

describe("sample sizes of recorded tests", () => {
  it("counts every run once and keeps runs without a number apart", () => {
    const sizes = sampleSizes(ledger);
    expect([sizes.runs, sizes.numbered]).toEqual([287, 267]);
    expect(sizes.rows.map(row => [row.status, row.values.length, row.median])).toEqual([["verified", 115, 4762], ["null", 108, 5953.5], ["retracted", 8, 29.5], ["provisional", 5, 3882]]);
    expect([sizes.untestable.runs, sizes.untestable.median]).toEqual([31, 0]);
    expect(sizes.rows.reduce((sum, row) => sum + row.runs, sizes.untestable.runs)).toBe(sizes.runs);
  });

  it("draws one dot for each test with a sample and none for the untestable", () => {
    const { container } = render(<SampleSizes ledger={ledger} />);
    expect(container.querySelectorAll("circle.ss-held")).toHaveLength(115);
    expect(container.querySelectorAll("circle")).toHaveLength(115 + 108 + 8 + 5);
    expect(container.querySelectorAll(".ss-median")).toHaveLength(4);
    expect(screen.getByRole("heading", { name: /not tested on less data: the middle sample was 5,953.5, against 4,762/ })).toBeVisible();
    expect(container.querySelector("figcaption")).toHaveTextContent("31 tests that could not be carried out (24 of them have a sample of zero) and 20 tests with no recorded sample");
  });

  it("never sets two dots on top of each other", () => {
    const dots = stackDots([10, 10, 10, 12, 40]);
    dots.forEach((a, i) => dots.slice(i + 1).forEach(b => expect(a.lane !== b.lane || Math.abs(a.x - b.x) >= 7).toBe(true)));
    expect(dots[dots.length - 1].lane).toBe(0);
    expect([median([]), median([3, 1]), median([5, 1, 3])]).toEqual([null, 2, 3]);
  });
});
