import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { COMPARISON_FIGURES } from "@/lib/figures";
import RetractionsPage from "./page";
import { RETRACTED_FIGURE, parsePacketTable } from "./packetTable";
import RetractionStoryStub from "../retraction-story/page";
import AnalyticsRetractionStub from "../../../(analytics)/analytics/findings/retraction/page";

const FIG = RETRACTED_FIGURE;

describe("retraction record", () => {
  it("renders the packet table with every retracted figure inside a Retracted row", () => {
    const { container } = render(<RetractionsPage />);
    const rows = [...container.querySelectorAll("tbody tr")];
    expect(rows.length).toBeGreaterThanOrEqual(10);
    const flagged = rows.filter((r) => FIG.test(r.textContent ?? ""));
    expect(flagged.length).toBeGreaterThanOrEqual(4);
    for (const r of rows) {
      const hit = new RegExp(RETRACTED_FIGURE.source).test(r.textContent ?? "");
      if (hit) expect(r.textContent).toMatch(/retracted/i);
    }
    // Each retracted row carries a replacement and a YYYY-MM-DD date.
    for (const r of flagged) {
      const cells = r.querySelectorAll("td");
      expect(cells[3].textContent?.trim().length).toBeGreaterThan(10);
      expect(cells[0].textContent).toMatch(/\d{4}-\d{2}-\d{2}/);
    }
    // Each withdrawn figure is also listed with a one-line cause; every one sits in a struck-out, labelled item.
    const items = [...container.querySelectorAll('[data-testid="withdrawn-list"] > li')];
    expect(items).toHaveLength(4);
    for (const li of items) {
      expect(li.textContent).toMatch(/^Withdrawn \(retracted \d{4}-\d{2}-\d{2}\): /);
      expect(li.textContent).toContain("Cause: ");
      expect(FIG.test(li.querySelector("del")!.textContent!)).toBe(true);
    }
    // Nothing outside the table and those items carries a retracted figure.
    const outside = container.cloneNode(true) as HTMLElement;
    outside.querySelector("table")?.remove();
    outside.querySelectorAll("del").forEach((d) => d.remove());
    expect(new RegExp(RETRACTED_FIGURE.source).test(outside.textContent ?? "")).toBe(false);
  });

  it("shows what stands now, read from the canonical figures", () => {
    const { container } = render(<RetractionsPage />);
    const text = container.querySelector("#stands")!.textContent!;
    const f = COMPARISON_FIGURES;
    for (const k of ["mlb_ml_pregame_vs_close", "soccer_ou25_pregame_vs_close", "nba_ml_pregame_vs_close_shin"] as const) {
      expect(text).toContain(f[k].model.toFixed(4));
      expect(text).toContain(f[k].close.toFixed(4));
      expect(f[k].model).toBeGreaterThan(f[k].close);
    }
    expect(f.nba_ml_pregame_vs_close_shin.ci95[0]).toBeLessThan(0); // "may be chance"
    for (const a of container.querySelectorAll('nav[aria-label="On this page"] a')) expect(container.querySelector(a.getAttribute("href")!)).not.toBeNull();
  });

  it("filters coaching sentences and return figures at render time; tracking row is three sentences", () => {
    const { container } = render(<RetractionsPage />);
    const txt = container.textContent ?? "";
    expect(txt).not.toContain("Apply as an ML-infra/modeling/CV hire.");
    expect(txt).not.toContain("that is the discipline, not an embarrassment");
    expect(txt).toContain("includes the first red run and its fix.");
    for (const r of container.querySelectorAll("tbody tr")) {
      const say = r.querySelectorAll("td")[3].textContent ?? "";
      expect(say).not.toMatch(/[~+-]\s?-?\d+(?:\.\d+)?%|break-even|ROI|P&L/);
    }
    expect(txt).not.toMatch(/~-4%|-2\.00%/);
    const tracking = [...container.querySelectorAll("tbody tr")].find((r) => /reliably follows players/.test(r.textContent ?? ""))!;
    const why = tracking.querySelectorAll("td")[2].textContent ?? "";
    expect(why.split(/(?<=\.)\s+(?=[A-Z])/).length).toBe(3);
    expect(why).toMatch(/2026-09-04/);
    expect(why).toMatch(/G267/);
    expect(container.querySelector("header")!.textContent).toContain("I withdrew six of my own headline figures because they were wrong.");
    expect(txt).toContain("The six withdrawn figures sit in four rows");
    expect(txt).toMatch(/only inside retraction framing: here and the methodology\s+do-not-claim list/);
    expect(container.querySelectorAll('tbody tr[data-status="Retracted"]').length).toBe(4);
  });

  it("parses a minimal table and marks status by figure", () => {
    const md = "## 4. Retired\n\n| a | b | c |\n|---|---|---|\n| **\"+18.38% x\"** | why | say |\n| \"13 months\" (added 2026-10-19) | w | s |\n\n## 5. Next\n";
    const rows = parsePacketTable(md)!;
    expect(rows.map((r) => r.status)).toEqual(["Retracted", "Retired"]);
    expect(rows[1].date).toBe("2026-10-19");
  });

  it("old retraction routes are stubs without the figures", () => {
    for (const Stub of [RetractionStoryStub, AnalyticsRetractionStub]) {
      const { container, unmount } = render(<Stub />);
      expect(container.querySelector('meta[http-equiv="refresh"]')?.getAttribute("content")).toContain("/evidence/retractions/");
      expect(new RegExp(RETRACTED_FIGURE.source).test(container.textContent ?? "")).toBe(false);
      unmount();
    }
  });
});
