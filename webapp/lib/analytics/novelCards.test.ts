import { describe, expect, it } from "vitest";
import { selectNovelMeasurement } from "./novelCards";

describe("selectNovelMeasurement", () => {
  it("marks the historical fatigue effect under review without echoing its numeric headline", () => {
    const card = selectNovelMeasurement("novel_schedule_fatigue_tax", {
      headline: "DEN -0.38 pts/100 ORtg; anchor -1.73",
      results: [{ team: "DEN", b2b_games: 17, b2b_freq: .218, sft_credible_pts_per100_ortg: -.3771 }],
    });
    expect(card).toMatchObject({ lead: "Under review", verdict: "under-review" });
    expect(card.denominator).toContain("1 team-seasons");
    expect(`${card.lead} ${card.result} ${card.limitation}`).not.toMatch(/-1\.73|-0\.38|-0\.3771/);
  });
  it("holds the harvest gap under review without printing its superseded figures", async () => {
    const { readFile } = await import("node:fs/promises");
    const artifact = JSON.parse(await readFile("public/data/showcase/novel_overreaction_harvest_gap.json", "utf8"));
    const card = selectNovelMeasurement("novel_overreaction_harvest_gap", artifact);
    expect(card).toMatchObject({ lead: "Under review", verdict: "under-review" });
    for (const row of artifact.results) expect(`${card.leadLabel} ${card.result} ${card.limitation}`).not.toContain(String(row.ohg));
    expect(card.limitation).not.toMatch(/0\.38|0\.22/);
  });

  it("names the sport and the true denominator on the timing cards", async () => {
    const { readFile } = await import("node:fs/promises");
    const load = async (id: string) => selectNovelMeasurement(id, JSON.parse(await readFile(`public/data/showcase/${id}.json`, "utf8")));
    const halfLife = await load("novel_line_half_life");
    expect(halfLife.leadLabel).toContain("MLB");
    expect(halfLife.result).toContain("Capture windows run 14 to 30 days per sport between 2026-06-18 and 2026-07-17, not a season.");
    const liveClock = await load("novel_live_clock_fraction");
    expect(liveClock.denominator).toBe("97 decided games of 174 usable");
    const foresight = await load("novel_market_foresight_premium");
    expect(foresight.result).toContain("last 0.411 (n=46)");
    expect(foresight.result).toContain("do not show a trend");
    const loadBearing = await load("novel_load_bearing_index");
    expect(loadBearing.result).toContain("the same player for 1 of 30 teams. The two methods use different seasons.");
  });

  it("selects the rest-asymmetry contrast panel", () => {
    const contrast = "0.0892";
    const artifact = {
      headline: "rest headline",
      verdict: "rest verdict",
      caveat: "rest caveat",
      panels: {
        rest_differential: { n_games: "4793", cells: [{ cell: "equal", n_games: "2639" }] },
        contrast_vs_equal_rest: [{ cell: "home +2 or more", n_games: "259", delta_vs_equal: contrast, ci95: ["0.0257", "0.1502"] }],
      },
    };
    const card = selectNovelMeasurement("novel_rest_asymmetry", artifact);

    expect(card.lead).toBe(contrast);
    expect(card.interval).toContain(String(artifact.panels.contrast_vs_equal_rest[0].ci95[0]));
    expect(card.denominator).toBe("259 games with at least two extra home rest days versus 2,639 equal-rest games");
    expect(card.leadLabel).toBe("home win-rate difference with at least two extra rest days versus equal rest");
  });

  it("selects the starter-rest bucket frequencies", () => {
    const buckets = [
      { cell: "4", win_frequency: "0.5027", ci95: ["0.4984", "0.5069"] },
      { cell: "5", win_frequency: "0.5023", ci95: ["0.4970", "0.5077"] },
      { cell: "6 or more", win_frequency: "0.4999", ci95: ["0.4914", "0.5079"] },
    ];
    const artifact = { headline: "starter headline", verdict: "Recorded as a null.", caveat: "starter caveat", panels: { rest_buckets: { n_starts: "52078", cells: buckets } } };
    const card = selectNovelMeasurement("novel_starter_rest_absorption", artifact);

    expect(card.lead).toBe(buckets.map((bucket) => bucket.win_frequency).join(" / "));
    expect(card.interval).toContain(String(buckets[0].ci95[0]));
    expect(card.verdict).toBe("null");
  });

  it("marks mixed repeat-pitch claims as mixed and prints both outcomes", () => {
    const overall = { n_pairs: "511807", excess: "0.0367", ci95: ["0.0348", "0.0385"] };
    const claims = [{ claim: "Claim one.", verdict: "CONFIRMED" }, { claim: "Claim two.", verdict: "CONTRADICTED" }];
    const artifact = { headline: "pitch headline", caveat: "pitch caveat", panels: { overall: { cells: [overall] } }, preregistered_claims: claims };
    const card = selectNovelMeasurement("novel_pitch_repeat_excess", artifact);

    expect(card.lead).toBe(overall.excess);
    expect(card.interval).toContain(String(overall.ci95[0]));
    expect(card.result).toContain(claims[0].claim.replace(/[.!?]+$/, ""));
    expect(card.result).toContain(claims[1].claim.replace(/[.!?]+$/, ""));
    expect(card.result).toContain("Directions tested: 1 confirmed; 1 contradicted");
    expect(card.verdict).toBe("mixed");
  });

  it.each([
    ["confirmed", { preregistered_claims: [{ claim: "Claim one.", verdict: "CONFIRMED" }] }],
    ["contradicted", { preregistered_claims: [{ claim: "Claim one.", verdict: "CONTRADICTED" }] }],
    ["descriptive", { preregistered_claims: [] }],
    ["descriptive", { preregistered_claims: [{ claim: "Claim one.", verdict: "UNDECIDED" }] }],
    ["descriptive", { preregistered_claims: [{ claim: "Claim one.", verdict: "CONFIRMED" }, { claim: "Claim two.", verdict: "UNDECIDED" }] }],
    ["descriptive", { preregistered_claims: [{ claim: "Claim one.", verdict: "CONTRADICTED" }, { claim: "Claim two." }] }],
    ["descriptive", { preregistered_claims: [{ claim: "", verdict: "CONFIRMED" }] }],
    ["descriptive", { preregistered_claims: [{ claim: "   ", verdict: "CONFIRMED" }] }],
    ["descriptive", { preregistered_claims: [{ claim: "!!!", verdict: "CONTRADICTED" }] }],
    ["descriptive", { preregistered_claims: [{ verdict: "CONTRADICTED" }] }],
    ["descriptive", { preregistered_claims: [null, { claim: "Claim two.", verdict: "CONFIRMED" }] }],
    ["descriptive", {}],
  ] as const)("uses %s only when every repeat-pitch claim has a recognized outcome", (verdict, artifact) => {
    const card = selectNovelMeasurement("novel_pitch_repeat_excess", { panels: { overall: { cells: [{}] } }, ...artifact });
    expect(card.verdict).toBe(verdict);
  });

  it("classifies the published repeat-pitch artifact as mixed", async () => {
    const { readFile } = await import("node:fs/promises");
    const artifact = JSON.parse(await readFile("public/data/showcase/novel_pitch_repeat_excess.json", "utf8"));
    const card = selectNovelMeasurement("novel_pitch_repeat_excess", artifact);

    expect(card).toMatchObject({ lead: "0.0367", denominator: "511,807 adjacent pitch pairs", interval: "[0.0348, 0.0385]", verdict: "mixed" });
    expect(card.result).toContain("Directions tested: 1 confirmed; 2 contradicted");
  });
});
