// The drawn curves hold the file's own bins, and each title stays true of the bins under it.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadPapers } from "@/lib/analytics/papers.server";
import { loadArtifact } from "@/lib/showcase.server";
import { PaperBlockView } from "./PaperBlocks";
import { CURVES, reliabilityCurves } from "./PaperReliabilityCurves";

type R = Record<string, any>;
const gaps = (id: string, panel: number, series = 0) => reliabilityCurves(id)!.panels[panel].series[series].points.map(p => p.y - p.p);

describe("PaperReliabilityCurves", () => {
  it("draws one dot per published bin and prints the same values in the table", () => {
    for (const id of Object.keys(CURVES)) {
      const { container, unmount } = render(<PaperBlockView block={{ type: "figure", module: id, caption: "Bins" }} />);
      const points = reliabilityCurves(id)!.panels.flatMap(panel => panel.series.flatMap(s => s.points));
      expect(container.querySelectorAll("circle")).toHaveLength(points.length);
      expect(container.querySelectorAll("tbody tr")).toHaveLength(points.length);
      for (const p of points) expect(p.p >= CURVES[id].lo && p.p <= 1 && p.y >= CURVES[id].lo && p.y <= 1, `${id} ${p.p}`).toBe(true);
      expect(container.textContent).not.toMatch(/n not published|No chart is published|NaN|undefined/);
      unmount();
    }
    const bin = (loadArtifact("murphy_decomposition") as unknown as R).sports.mlb.model_prob.bins[0];
    render(<PaperBlockView block={{ type: "figure", module: "murphy_decomposition", caption: "Bins" }} />);
    const row = within(screen.getByTestId("paper-curves")).getAllByRole("row", { hidden: true })[1];
    expect(row).toHaveTextContent(`${(bin.mean_p * 100).toFixed(1)}%${(bin.mean_y * 100).toFixed(1)}%${bin.n.toLocaleString("en-US")}`);
    expect(screen.getByRole("link", { name: /calibration page/ })).toHaveAttribute("href", expect.stringMatching(/^\/analytics\/calibration\/?#reliability-h$/));
  });

  it("keeps the titles true of the bins", () => {
    const widest = (panel: number, series: number) => Math.max(...gaps("murphy_decomposition", panel, series).map(Math.abs));
    for (const series of [0, 1]) {
      expect(widest(0, series)).toBeLessThan(widest(1, series));
      expect(Math.min(...gaps("murphy_decomposition", 1, series))).toBeGreaterThan(0);
    }
    const rising = (v: number[]) => v.every((x, i) => i === 0 || x > v[i - 1]);
    expect(rising(gaps("market_favorite_longshot", 0))).toBe(true);
    expect(rising(gaps("market_favorite_longshot", 1))).toBe(false);
  });

  it("keeps the tables written into the two papers equal to the files they cite", () => {
    const table = (slug: string, caption: string) => {
      const blocks = loadPapers().find(p => p.slug === slug)!.sections.flatMap(s => s.blocks);
      return blocks.flatMap(b => (b.type === "table" && b.caption.startsWith(caption) ? [b.rows] : []))[0];
    };
    const murphy = (loadArtifact("murphy_decomposition") as unknown as R).sports;
    for (const [sport, ...cells] of table("brier-decomposition-reliability-resolution", "Table 1b")) {
      const { model_prob: m, market_prob: k } = murphy[sport];
      const total = m.brier - k.brier, penalty = m.reliability - k.reliability, lost = k.resolution - m.resolution;
      const remainder = m.brier - m.reconstructed_brier - (k.brier - k.reconstructed_brier);
      [penalty, lost, remainder, total].forEach((value, i) => expect(Number(cells[i]), `${sport} ${i}`).toBeCloseTo(value, 6));
      expect(penalty + lost + remainder).toBeCloseTo(total, 5);
    }
    const stability = (loadArtifact("calibration_stability") as unknown as R).sports;
    for (const [sport, caption] of [["mlb", "MLB model-side"], ["soccer_intl", "International soccer model-side"]]) {
      const rows = table("repeated-observations-and-effective-support", caption);
      const bins: R[] = stability[sport].sides.model_prob.bins;
      expect(rows).toHaveLength(bins.length);
      bins.forEach((b, i) => expect(rows[i]).toEqual([
        `${b.bin_lo.toFixed(1)}-${b.bin_hi.toFixed(1)}`, b.n.toLocaleString("en-US"), String(b.n_games), (b.n / b.n_games).toFixed(1), b.gap.toFixed(4),
        `${b.gap_ci[0].toFixed(4)} to ${b.gap_ci[1].toFixed(4)}`, b.low_n ? "not judged, under 5 games" : b.significant ? "yes" : "no",
      ]));
    }
  });

  it("is used by a published paper for every file it can draw", () => {
    const used = new Set(loadPapers().flatMap(p => p.sections.flatMap(s => s.blocks.flatMap(b => (b.type === "figure" ? [b.module] : [])))));
    for (const id of Object.keys(CURVES)) expect(used.has(id), id).toBe(true);
  });
});
