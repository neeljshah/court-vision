// The five pages that use RowPlot: contents links resolve, one h1, no hole in a figure, wording rules.
import { appendFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BANNED_COPY, RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import Blowout, { metadata as blowout } from "@/app/(analytics)/analytics/blowout-timing/page";
import Count, { metadata as countMeta } from "@/app/(analytics)/analytics/count-context/page";
import Novel, { metadata as novel } from "@/app/(analytics)/analytics/novel/page";
import Pitch, { metadata as pitch } from "@/app/(analytics)/analytics/pitch-sequencing/page";
import States, { metadata as states } from "@/app/(analytics)/analytics/state-contrasts/page";

describe("game-state pages", () => {
  it.each([["blowout-timing", Blowout, blowout], ["count-context", Count, countMeta], ["novel", Novel, novel], ["pitch-sequencing", Pitch, pitch], ["state-contrasts", States, states]] as const)("%s", (name, Page, meta) => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(String(meta.description).length).toBeLessThan(160);
    const answer = screen.getByRole("region", { name: "The answer in short" }).textContent!;
    if (process.env.A5_TEXT) appendFileSync(process.env.A5_TEXT, `[${name}] ANSWER ${answer}\n`);
    expect(answer).toMatch(/\d/);
    expect(answer).not.toMatch(/undefined|NaN|not published (games|ticks|forecasts)/);
    expect(BANNED_COPY.test(answer)).toBe(false);
    const band = within(screen.getByRole("list", { name: "Key figures" })).getAllByRole("listitem");
    expect(band.length).toBeGreaterThan(1);
    for (const item of band) {
      expect(item.textContent).toMatch(/File dated \d{4}-\d{2}-\d{2}\.$/);
      expect(item.textContent).not.toMatch(/undefined|NaN|not published/);
      expect(BANNED_COPY.test(item.textContent!)).toBe(false);
    }
    const links = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    for (const link of links) expect(container.querySelector(link.getAttribute("href")!), link.textContent!).not.toBeNull();
    const ids = [...container.querySelectorAll("[id]")].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const plots = [...container.querySelectorAll("figure[aria-labelledby]")];
    expect(plots.length).toBeGreaterThan(1);
    for (const plot of plots) {
      const text = plot.textContent!;
      if (process.env.A5_TEXT) appendFileSync(process.env.A5_TEXT, `[${name}] ${[...plot.children].map((c) => c.textContent).join(" | ")}\n`);
      expect(text).not.toMatch(/undefined|NaN|null\b(?! result)/);
      expect(BANNED_COPY.test(text)).toBe(false);
      for (const token of RETRACTED_TOKENS) expect(text).not.toContain(token);
    }
  });
});
