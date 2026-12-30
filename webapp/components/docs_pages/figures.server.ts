// figures.server.ts -- the three pregame results as chart rows, read from
// docs/evidence/CANONICAL_FIGURES.json; shared by /faq/ and /verify/.
import { plainVerdict } from "@/components/home/HomeVerdictRows";
import { headlineFigures } from "@/lib/canonicalFigures.server";
import type { IntervalRow } from "./IntervalRows";

const NAME: Record<string, string> = {
  mlb_ml_pregame_vs_close: "MLB winner",
  soccer_ou25_pregame_vs_close: "Soccer over/under 2.5 goals",
  nba_ml_pregame_vs_close_shin: "NBA winner",
};

export function pregameRows(): { rows: IntervalRow[]; asOf: string } {
  const figs = headlineFigures();
  const rows = figs.map((f) => {
    if (f.n == null || f.gap == null || !f.ci95) throw new Error(`CANONICAL_FIGURES.json: ${f.key} has no n, gap or ci95`);
    return { label: NAME[f.key] ?? f.key, n: f.n, gap: f.gap, lo: f.ci95[0], hi: f.ci95[1], note: plainVerdict(f) };
  });
  return { rows, asOf: figs.map((f) => f.as_of).sort()[0] };
}
