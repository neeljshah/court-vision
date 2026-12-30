// Corrections of 2026-12-30 to the prepared answers: the soccer fault travels with the result, a failed
// search is never told as an efficient market, and the football answers quote their document.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AskEntry } from "./askSearch";
import { resolveQuestion } from "./askSearch";
import { loadScoutCorpus } from "./scoutCorpus.server";

const dir = join(process.cwd(), "public/data/ask");
const read = (file: string) => (JSON.parse(readFileSync(join(dir, file), "utf8")) as { entries: AskEntry[] }).entries;
const curated = read("corpus.json");
const corpus = loadScoutCorpus();

describe("corrected Scout answers", () => {
  it("marks the soccer over/under result as provisional wherever it is quoted", () => {
    // The devigging answer names the market but quotes no result.
    const quoting = curated.filter(entry => /Over\/Under 2\.5|7,558/.test(entry.a.answer) && entry.q !== "Which devigging method do you use?");
    expect(quoting.length).toBeGreaterThanOrEqual(9);
    for (const entry of quoting) expect(entry.a.answer, entry.q).toMatch(/matches played earlier on the same day/);
  });

  it("draws no efficient-market conclusion from rejected candidates and no cause for the tennis gap", () => {
    for (const entry of curated) {
      expect(entry.a.answer, entry.q).not.toMatch(/market is efficient on|honest market-efficiency evidence|points to market efficiency|finding is that the market is efficient/i);
    }
    // The decomposition says where the MLB gap sits, not why.
    for (const q of ["Why does it matter whether a gap is reliability or resolution?", "Which is the bigger problem, miscalibration or missing information?"]) {
      expect(curated.find(entry => entry.q === q)!.a.answer).toContain("cause of the resolution gap was not isolated");
    }
    expect(resolveQuestion("Is the market efficient?", corpus)?.entry?.a.answer).toContain("None of the tested candidates met the stated criteria on two independent samples");
    const tennis = resolveQuestion("How does the model do on tennis pregame versus the market?", corpus)?.entry?.a.answer;
    expect(tennis).toContain("0.0149 Brier points over 7,374 matches");
    expect(tennis).toContain("cannot isolate the cause");
  });

  it("gives the constant 50% score on soccer that the draw share implies", () => {
    const audit = JSON.parse(readFileSync(join(process.cwd(), "public/data/audits/mlb-ingame-regeneration.json"), "utf8")) as { reading: string[] };
    const share = Number(audit.reading.join(" ").match(/draw share of scored ticks fell from 0\.\d+ to (0\.\d+)/)![1]);
    const quoting = curated.filter(entry => entry.a.answer.includes("a constant 50% forecast scores"));
    expect(quoting).toHaveLength(2);
    for (const entry of quoting) expect(entry.a.answer).toContain(`scores ${(0.25 * (1 - share)).toFixed(4)} on these soccer ticks`);
  });

  it("ranks players and teams against the whole atlas table", () => {
    type Rows = { entries: { entity: string; key_numbers: Record<string, number> }[] };
    const table = (file: string) => (JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", file), "utf8")) as Rows).entries;
    const rank = (rows: Rows["entries"], key: string, name: string) => {
      const value = rows.find(row => row.entity === name)!.key_numbers[key];
      return 1 + rows.filter(row => row.key_numbers[key] > value).length;
    };
    const players = table("atlas_nba_manifest.json"), teams = table("atlas_nba_teams_manifest.json");
    const answer = (q: string) => curated.find(entry => entry.q === q)!.a.answer;
    expect([players.length, teams.length]).toEqual([482, 30]);
    expect(rank(players, "career_ft_pct", "Damian Lillard")).toBe(4);
    expect(answer("How good is Damian Lillard at the free-throw line?")).toContain("fourth-highest among the 482 players");
    expect(rank(players, "career_games", "Shai Gilgeous-Alexander")).toBe(23);
    expect(answer("How efficient is Shai Gilgeous-Alexander for a guard?")).toContain("tied for 23rd among the 482 players");
    expect(rank(players, "career_ast_per36", "Ja Morant")).toBe(9);
    expect(answer("How much has Ja Morant actually played over this window?")).toContain("tied for ninth among the 482 players");
    const games = players.map(row => row.key_numbers.career_games).sort((a, b) => a - b);
    expect((games[240] + games[241]) / 2).toBe(150);
    expect(answer("What is the catch with Joel Embiid's numbers?")).toContain("below the median of 150 games for the 482 players");
    expect(rank(teams, "top_contributor_pra_per36", teams.find(row => row.entity.includes("OKC"))!.entity)).toBe(3);
    expect(answer("How dominant is SGA's box production for the Thunder?")).toContain("third-highest top-contributor rate of the 30 teams");
  });

  it("publishes each topic file's answers unchanged", () => {
    const published = new Map(curated.map(entry => [entry.a.answer, entry]));
    for (const file of readdirSync(dir).filter(name => name !== "corpus.json")) {
      for (const entry of read(file)) expect(published.has(entry.a.answer), `${file}: ${entry.q}`).toBe(true);
    }
  });

  it("answers football questions with figures that its document prints", () => {
    const doc = readFileSync(join(process.cwd(), "../docs/FOOTBALL_TRACKING.md"), "utf8").replace(/\s+/g, " ");
    const football = curated.filter(entry => entry.bucket === "football-tracking");
    expect(football.length).toBeGreaterThan(0);
    for (const entry of football) {
      expect(resolveQuestion(entry.q, corpus)).toMatchObject({ kind: "direct", entry: { q: entry.q } });
      for (const figure of entry.a.answer.match(/\d+(?:\.\d+)?%?/g) || []) {
        expect(new RegExp(`(?<![\\d.])${figure.replace(".", "\\.")}(?!\\d)`).test(doc), `${entry.q}: ${figure}`).toBe(true);
      }
    }
    expect(resolveQuestion("Is there a known fault in the soccer over/under result?", corpus)?.entry?.a.source_artifact).toBe("docs/KNOWN_LIMITATIONS.md");
  });
});
