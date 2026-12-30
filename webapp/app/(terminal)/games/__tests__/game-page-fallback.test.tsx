// game-page-fallback.test.tsx -- what a reader without JavaScript gets on a game page: the
// teams, the capture date and the model's chances from the snapshot file.
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import mlb from "@/public/demo-data/api_predict_mlb.json";

vi.mock("@/lib/fetchHonest", async (orig) => ({ ...(await orig<typeof import("@/lib/fetchHonest")>()), isSnapshotMode: true }));
vi.mock("../[sport]/[gameId]/GameView", () => ({ GameView: () => { throw new Promise(() => { /* stays suspended */ }); } }));

import GamePage from "../[sport]/[gameId]/page";

describe("game page before the forecast loads", () => {
  it("prints the model's chances from the file and that nothing was traded", async () => {
    const g = mlb.predictions.find((r) => r.game_id === "401816143")!;
    const { container } = render(await GamePage({ params: { sport: "mlb", gameId: g.game_id } }));
    const text = container.textContent ?? "";
    expect(text).toContain(`${g.home} ${(g.pregame_probs.home_ml * 100).toFixed(1)}%, ${g.away} ${(g.pregame_probs.away_ml * 100).toFixed(1)}%`);
    expect(text).toMatch(/nothing was traded on this game/);
  });
});
