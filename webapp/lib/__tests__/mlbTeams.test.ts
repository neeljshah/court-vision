import { describe, expect, it } from "vitest";
import mlb from "@/public/demo-data/api_predict_mlb.json";
import { clubName, clubNames, mlbRowReversed, tickerDay } from "../mlbTeams";

const listing = mlb.predictions.filter((r) => r.game_id.startsWith("KXMLBGAME-"));

describe("mlbTeams", () => {
  it("turns every cut listing name in the snapshot into a full club name", () => {
    expect(listing.length).toBeGreaterThan(0);
    for (const row of listing) {
      const full = clubNames("mlb", row);
      expect(full.home, row.home).not.toBe(row.home);
      expect(full.away, row.away).not.toBe(row.away);
    }
    expect(clubName("mlb", "Los Angeles D")).toBe("Los Angeles Dodgers");
    expect(clubName("mlb", "New York Mets")).toBe("New York Mets");
    expect(clubName("nba", "Atlanta")).toBe("Atlanta");
  });

  it("reads a swapped row from the ticker's own team order", () => {
    const row = (game_id: string, away: string, home: string) => mlbRowReversed({ game_id, away, home });
    expect(row("KXMLBGAME-26JUL181610SDKC", "Kansas City", "San Diego")).toBe(true);
    expect(row("KXMLBGAME-26JUL181610SDKC", "San Diego Padres", "Kansas City Royals")).toBe(false);
    expect(row("KXMLBGAME-26JUL182008LADNYY", "Los Angeles D", "New York Y")).toBe(false);
    expect(row("401816143", "New York Mets", "Philadelphia Phillies")).toBe(false);
    expect(listing.filter(mlbRowReversed)).toHaveLength(8);
  });

  it("reads the listed day from a ticker only", () => {
    expect(tickerDay("KXMLBGAME-26JUL181610SDKC")).toBe("18 Jul 2026");
    expect(tickerDay("fd:35816158")).toBeNull();
  });
});
