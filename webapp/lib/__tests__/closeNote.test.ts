import { describe, expect, it } from "vitest";
import { closeNote, headlineFigures, verdictPhrase } from "../canonicalFigures.server";
import { plainDay } from "@/components/shell/snapshot.server";

describe("closeNote", () => {
  it("prints the many-game verdict of the sport from the canonical figures", () => {
    for (const f of headlineFigures()) {
      const note = closeNote(f.sport);
      expect(note).toMatch(/^One game cannot be scored against the close/);
      expect(note).toContain(`${f.n!.toLocaleString("en-US")} games: ${verdictPhrase(f)} (as of ${f.as_of}).`);
    }
    expect(verdictPhrase({ ...headlineFigures()[0], sport: "mlb", market: "moneyline", verdict: "TRAILS_CLOSE" })).toBe("MLB moneyline trails the close");
  });

  it("names no verdict for a sport without a figure", () => {
    expect(closeNote("tennis")).toMatch(/No many-game verdict is published here for this sport\.$/);
  });
});

describe("plainDay", () => {
  it("writes a day in words and passes other text through", () => {
    expect(plainDay("2026-10-22")).toBe("22 Oct 2026");
    expect(plainDay("not stated")).toBe("not stated");
  });
});
