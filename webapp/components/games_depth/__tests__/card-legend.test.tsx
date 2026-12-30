// card-legend.test.tsx -- the /games/ legend explains only labels the published cards print,
// and the per-sport lines carry the numbers of CANONICAL_FIGURES.json.
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import mlb from "@/public/demo-data/api_predict_mlb.json";
import soccer from "@/public/demo-data/api_predict_soccer.json";
import mlbSlate from "@/public/demo-data/api_board_slate_sport_mlb.json";
import soccerSlate from "@/public/demo-data/api_board_slate_sport_soccer.json";
import type { PredictRecord } from "@/lib/p5api";
import type { Slate } from "@/lib/board";

vi.mock("@/lib/fetchHonest", async (orig) => ({ ...(await orig<typeof import("@/lib/fetchHonest")>()), isSnapshotMode: true }));

import { GameCard } from "@/app/(terminal)/games/GameCard";
import { matchSlateGame } from "@/app/(terminal)/games/card-utils";
import { headlineFigures } from "@/lib/canonicalFigures.server";
import { CARD_TERMS, CardLegend } from "../CardLegend";
import { SportVerdicts } from "../SportVerdicts";

describe("CardLegend", () => {
  it("every label is printed by at least one published card, and no card reads STALE", () => {
    const { container } = render(<>
      {([["mlb", mlb, mlbSlate], ["soccer", soccer, soccerSlate]] as const).flatMap(([sport, env, slate]) =>
        (env.predictions as unknown as PredictRecord[]).map((rec) => (
          <GameCard key={rec.game_id} sport={sport} rec={rec} edge={null}
            slateGame={matchSlateGame(slate as unknown as Slate, rec)} />
        )))}
    </>);
    const text = (container.textContent ?? "").toLowerCase();
    for (const t of CARD_TERMS) expect(text, t.label).toContain(t.label);
    expect(text).not.toContain("stale");
  });

  it("renders one definition per label", () => {
    render(<CardLegend />);
    expect(screen.getByTestId("card-legend").querySelectorAll("dt")).toHaveLength(CARD_TERMS.length);
  });
});

describe("SportVerdicts", () => {
  it("prints each sport's sample and gap from the file, and says when there is none", () => {
    render(<SportVerdicts sports={[{ sport: "nba", label: "NBA" }, { sport: "mlb", label: "MLB" },
      { sport: "soccer", label: "SOCCER" }, { sport: "tennis", label: "TENNIS" }]} />);
    const lines = [...screen.getByTestId("sport-verdicts").querySelectorAll("li")].map((li) => li.textContent ?? "");
    for (const f of headlineFigures()) {
      const line = lines.find((l) => l.includes(`${f.n!.toLocaleString("en-US")} games`))!;
      expect(line).toContain(`gap +${f.gap!.toFixed(4)}`);
      expect(line).toContain(f.verdict === "TRAILS_CLOSE" ? "trails the close" : "cannot tell");
    }
    expect(lines[3]).toBe("TENNIS: no many-game comparison with the closing price is published here.");
  });
});
