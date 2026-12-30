// SportTable -- one card per sport: what is measured before and during the game, and where the
// tracking stands. Every figure is read from CANONICAL_FIGURES.json; a sport without a row says so.
import { plainVerdict, rowNote } from "@/components/home/HomeVerdictRows";
import { figure } from "@/lib/canonicalFigures.server";

const SPORTS: { name: string; pregame?: string; market?: string; live?: string; tracking: string }[] = [
  { name: "MLB", pregame: "mlb_ml_pregame_vs_close", market: "Winner", live: "mlb_ingame_vs_kalshi_mid", tracking: "Planned" },
  { name: "Soccer", pregame: "soccer_ou25_pregame_vs_close", market: "Over or under 2.5 goals", live: "soccer_ingame_vs_kalshi_mid", tracking: "Runs on full broadcasts" },
  { name: "NBA", pregame: "nba_ml_pregame_vs_close_shin", market: "Winner", tracking: "In development, on basketball clips" },
  { name: "Tennis", tracking: "Planned" },
];

function row(key?: string) {
  if (!key) return null;
  const f = figure(key);
  if (!f?.n || f.gap == null || !f.ci95) throw new Error(`about: CANONICAL_FIGURES.json has no complete ${key} row`);
  return f;
}
const sign = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`;

export function SportTable() {
  return (
    <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2" data-testid="sport-table">
      {SPORTS.map((s) => {
        const pre = row(s.pregame), live = row(s.live);
        return (
          <li key={s.name} className="border border-border bg-card p-3 text-sm leading-relaxed text-muted-foreground">
            <h3 className="m-0 text-base font-semibold text-foreground">{s.name}</h3>
            <dl className="m-0 mt-1 grid gap-2">
              <div>
                <dt className="text-xs">Before the game</dt>
                <dd className="m-0 text-foreground">
                  {pre ? <>{s.market}: {plainVerdict(pre)}. <span className="text-muted-foreground">Gap {sign(pre.gap!)} (95% interval {sign(pre.ci95![0])} to {sign(pre.ci95![1])}), {pre.n!.toLocaleString("en-US")} games.{rowNote(pre) ? ` ${rowNote(pre)}.` : ""}</span></>
                    : "No comparison with the closing price among my headline results."}
                </dd>
              </div>
              <div>
                <dt className="text-xs">During the game</dt>
                <dd className="m-0 text-foreground">
                  {live ? <>Behind the live price{live.sport === "soccer_intl" ? " when first measured" : ""}. <span className="text-muted-foreground">Gap {sign(live.gap!)}, {live.n} games{live.sport === "soccer_intl" ? ", international matches. Not re-established since a data repair" : ""}.</span></>
                    : "No live-price comparison among my headline results."}
                </dd>
              </div>
              <div><dt className="text-xs">Tracking from TV</dt><dd className="m-0 text-foreground">{s.tracking}</dd></div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
