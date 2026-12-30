// paperWords.test.ts -- every game of the published trail has its "@", and unknown codes stay as they are.
import { describe, expect, it } from "vitest";
import trail from "@/public/demo-data/api_paper_trail_limit_400.json";
import { gameName, paperWords } from "../paperWords";

describe("paper words", () => {
  it("splits the published game names and leaves an unknown shape alone", () => {
    for (const r of trail.trail) expect(gameName(r), r.matchup).toMatch(r.sport === "tennis" ? /^[A-Z]{3} v [A-Z]{3}$/ : /^[A-Z]{2,3} @ [A-Z]{2,3}$/);
    const mlb = (blob: string) => gameName({ sport: "mlb", matchup: `KXMLBGAME-26OCT072000${blob}`, game_id: "x" });
    expect([mlb("TBNYY"), mlb("NYYTB"), mlb("SDKC"), mlb("CWSCLE")]).toEqual(["TB @ NYY", "NYY @ TB", "SD @ KC", "CWS @ CLE"]);
    expect(mlb("ABCDE")).toBe("ABCDE");
    expect(gameName({ sport: "tennis", matchup: "", game_id: "A v B" })).toBe("A v B");
  });
  it("has words for every code of the published trail", () => {
    for (const r of trail.trail) for (const code of [r.market_type, r.clv_status]) expect(paperWords(code)).not.toMatch(/_/);
    expect(paperWords("new_code")).toBe("new_code");
  });
});
