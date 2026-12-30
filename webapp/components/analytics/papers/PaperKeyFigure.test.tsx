// Every paper opens with one chart whose values come from its own data file.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadPapers } from "@/lib/analytics/papers.server";
import { chartSample, formatKeyValue, keyFigure, PAPER_KEY_FIGURES, PaperKeyFigure } from "./PaperKeyFigure";

const DATA = join(process.cwd(), "public", "data");
const slugs = readdirSync(join(DATA, "papers")).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
const read = (id: string) => JSON.parse(readFileSync(join(DATA, "showcase", `${id}.json`), "utf8"));
const value = (slug: string, label: string) => keyFigure(slug)!.rows.find(row => row.label === label)!.value;

describe("PaperKeyFigure", () => {
  it("covers every published paper with finite values, a sample and a limit", () => {
    expect(Object.keys(PAPER_KEY_FIGURES).sort()).toEqual(slugs.sort());
    for (const slug of slugs) {
      const figure = keyFigure(slug);
      expect(figure, slug).not.toBeNull();
      expect(figure!.rows.length, slug).toBeGreaterThan(1);
      expect(new Set(figure!.rows.map(row => row.label)).size, slug).toBe(figure!.rows.length);
      for (const row of figure!.rows) {
        expect(Number.isFinite(row.value), `${slug}: ${row.label}`).toBe(true);
        expect(`${row.label} ${row.n ?? ""}`, slug).not.toMatch(/undefined|NaN|null/);
      }
      expect(figure!.sample, slug).toMatch(/\d/);
      expect(figure!.sample, slug).not.toMatch(/undefined|NaN/);
      expect(figure!.spec.title, slug).not.toMatch(/\d/);
      expect(figure!.spec.limit, slug).toMatch(/\.$/);
    }
  });

  it("uses only files the paper itself lists as evidence, or the game counts of the same rows", () => {
    for (const paper of loadPapers()) {
      const cited = new Set(paper.evidence.map(entry => entry.artifact));
      for (const id of PAPER_KEY_FIGURES[paper.slug].files) {
        if (id !== "calibration_stability") expect(cited.has(`${id}.json`), `${paper.slug}: ${id}`).toBe(true);
      }
    }
  });

  it("keeps each title true of the values it sits above", () => {
    const both = (slug: string) => { const v = keyFigure(slug)!.rows; for (let i = 0; i < v.length; i += 2) expect(v[i].value, `${slug} ${v[i].label}`).toBeGreaterThan(v[i + 1].value); };
    for (const slug of ["brier-decomposition-reliability-resolution", "calibration-over-time-and-market-type", "how-to-read-a-courtvision-paper", "what-carries-across-sports", "tennis-forecasts-held-to-the-reference"]) both(slug);
    const rows = (slug: string) => keyFigure(slug)!.rows.map(row => row.value);
    const falling = (v: number[]) => v.every((x, i) => i === 0 || x <= v[i - 1]);
    expect(falling([...rows("nba-rest-asymmetry")].reverse())).toBe(true);
    expect(falling([...rows("how-unequal-are-the-leagues")].reverse())).toBe(true);
    const behind = keyFigure("comebacks-by-deficit-and-time")!.rows;
    expect(falling([...behind].sort((a, b) => Number(/\d+/.exec(a.label)) - Number(/\d+/.exec(b.label))).map(row => row.value))).toBe(true);
    expect(Math.min(...rows("closing-reference-movement-measured"))).toBeGreaterThan(0);
    expect(Math.max(...rows("rest-load-and-outcomes-nba"))).toBeLessThan(0);
    // Run 2 holds more team-games than its tagged seasons do, so the seasons are only the recorded tag.
    expect(keyFigure("rest-load-and-outcomes-nba")!.sample).toMatch(/corpus tag in the record .*not checked/);
    const status = keyFigure("how-proposed-signals-survive-testing")!.rows;
    expect(status[0].value * 2).toBeLessThan(status.reduce((sum, row) => sum + row.value, 0));
    const [confirmed, none, untestable] = rows("the-graveyard-what-null-results-teach");
    expect(untestable * 2).toBeGreaterThan(rows("the-graveyard-what-null-results-teach").reduce((a, b) => a + b, 0));
    expect(none).toBeGreaterThan(confirmed);
    const pace = rows("pace-star-removal-and-momentum-nba");
    expect(pace[0]).toBeLessThan(pace[1]);
  });

  it("prints the file's own values beside the bars, with sample, limit and source", () => {
    const murphy = read("murphy_decomposition").sports.mlb;
    expect(value("brier-decomposition-reliability-resolution", "Baseball, model")).toBe(murphy.model_prob.brier);
    render(<PaperKeyFigure slug="brier-decomposition-reliability-resolution" />);
    const figure = screen.getByTestId("paper-key-figure");
    expect(within(figure).getByText(murphy.model_prob.brier.toFixed(4))).toBeInTheDocument();
    expect(figure).toHaveTextContent(`${murphy.n_rows.toLocaleString("en-US")} rows`);
    expect(figure).toHaveTextContent("Limit.");
    expect(within(figure).getByRole("link", { name: "murphy_decomposition.json" })).toBeInTheDocument();
  });

  it("gives a published chart its sample only where the two share one", () => {
    const usable = read("blowout_dynamics").sports.mlb.n_games_usable;
    expect(chartSample("blowout_dynamics")).toContain(`${usable} games of baseball`);
    expect(chartSample("cf_pace_variance")).toContain("a formula, not observed games");
    expect(chartSample("no_such_module")).toBeUndefined();
  });

  it("names a sample for every chart image a paper shows", () => {
    const drawn = loadPapers().flatMap(p => p.sections.flatMap(s => s.blocks.flatMap(b => (b.type === "figure" && existsSync(join(process.cwd(), "public", "img", "showcase", `${b.module}.png`)) ? [b.module] : []))));
    expect(drawn.length).toBeGreaterThan(10);
    for (const id of new Set(drawn)) {
      expect(chartSample(id), id).toMatch(/\d/);
      expect(chartSample(id), id).not.toMatch(/undefined|NaN/);
    }
  });

  it("draws signed bars from zero and renders nothing for an unknown paper", () => {
    expect(formatKeyValue(1.346, "signed", 1.346)).toBe("+1.35");
    expect(formatKeyValue(-0.1249, "signed", 0.1655)).toBe("-0.125");
    const { container } = render(<PaperKeyFigure slug="halftime-margins-and-the-second-half-nba" />);
    const [led, trailed] = [...container.querySelectorAll<HTMLElement>(".paper-key-bar")];
    expect(led.style.left).toBe("50%");
    expect(trailed.style.left).toBe("0%");
    expect(render(<PaperKeyFigure slug="no-such-paper" />).container).toBeEmptyDOMElement();
  });
});
