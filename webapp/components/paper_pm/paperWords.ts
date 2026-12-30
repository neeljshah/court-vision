// paperWords.ts -- the paper record's codes in plain words, and the game name of a fill with its "@".
// A code that is not here prints as it is.
import { humanizeMatchup } from "@/lib/betdesc";
import type { PaperTrailRow } from "@/lib/p5api";

const WORDS: Record<string, string> = {
  kalshi_ingame_contract: "in-game contract",
  no_close: "no closing price",
  true_close: "closing price recorded",
};
export const paperWords = (code: string): string => WORDS[code] ?? code;

/** The MLB codes with two letters; every other club has three (lib/mlbTeams.ts). */
const TWO = /^(AZ|KC|SD|SF|TB)$/;

/**
 * "TBNYY" -> "TB @ NYY". A ticker runs the two team codes together, and lib/betdesc splits only six
 * letters. MLB alone has a known code list, so only there can a shorter one be split; the rest stays.
 */
export function gameName(row: Pick<PaperTrailRow, "matchup" | "game_id" | "sport">): string {
  const label = humanizeMatchup(row.matchup || row.game_id);
  if (row.sport === "tennis") return label.replace(" @ ", " v "); // two players, nobody is at home
  if (row.sport !== "mlb" || !/^[A-Z]{4,5}$/.test(label)) return label;
  const cuts = [2, 3].map((i) => [label.slice(0, i), label.slice(i)])
    .filter((pair) => pair.every((code) => code.length === 3 || TWO.test(code)));
  return cuts.length === 1 ? cuts[0].join(" @ ") : label;
}
