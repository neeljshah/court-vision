// HomeVerdictRows -- the home first screen's headline verdicts (DESIGN_PRINCIPLES P2.1 item 2).
// Every block carries verdict word, n, interval, as-of and a receipt chip (P2.4); rows come
// from CANONICAL_FIGURES.json via lib/canonicalFigures.server, largest n first (P2.3).
// HomeResultLines is the first-screen form: the same three results, one plain line each, with the
// gap and its interval drawn beside it on one shared scale.
import Link from "next/link";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import { githubDoc } from "@/components/shell/nav";
import { VerdictLabel, type PacketVerdict } from "@/components/evidence";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";
import { GapAxis, GapStrip, gapScale } from "./GapChart";

const f4 = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);
const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", soccer: "Soccer" };

/** Packet qualifier: NBA moneyline matches the close only because it is underpowered. */
function qualifier(f: CanonicalFigure): PacketVerdict | null {
  if (f.verdict !== "MATCHES_CLOSE" || f.mde == null || f.ci95 == null) return null;
  return f.ci95[1] - f.ci95[0] > f.mde ? "UNDERPOWERED" : null;
}

const MARKET: Record<string, string> = { moneyline: "winner", "O/U 2.5": "over/under 2.5 goals" };

/** The verdict in plain words; a verdict these three rows never carried stays as the packet word. */
export function plainVerdict(f: CanonicalFigure): string {
  if (f.verdict === "TRAILS_CLOSE") return "trails the close";
  if (f.verdict === "MATCHES_CLOSE" && f.ci95 && f.ci95[0] <= 0 && f.ci95[1] >= 0) return "cannot tell, sample too small";
  return f.verdict;
}

/** The limit that belongs beside a pregame row wherever it is shown: the soccer row's open fault
 * (docs/KNOWN_LIMITATIONS.md) and the untimed NBA price (methodology, "De-vig and the close"). */
export function rowNote(f: Pick<CanonicalFigure, "sport">): string | null {
  if (f.sport === "soccer") return "Provisional";
  if (f.sport === "nba") return "Saved ESPN odds, not established as the final price";
  return null;
}

export function HomeResultLines({ figures }: { figures: CanonicalFigure[] }) {
  const scale = gapScale(figures);
  const row = "grid gap-x-5 gap-y-1 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:items-center";
  return (
    <div className="text-sm">
    <ul className="m-0 grid list-none gap-2 p-0" aria-label="Pregame results" data-testid="result-lines">
      {figures.map((f) => (
        <li key={f.key} className={`border-l-2 border-border pl-3 ${row}`}>
          <span>
          <b className="text-foreground">{SPORT[f.sport] ?? f.sport} {MARKET[f.market] ?? f.market}: {plainVerdict(f)}.</b>{" "}
          <span className="text-muted-foreground">
            Gap {f.gap != null ? f4(f.gap) : "--"}
            {f.ci95 ? ` (95% interval ${f4(f.ci95[0])} to ${f4(f.ci95[1])})` : ""}, {f.n?.toLocaleString("en-US") ?? "--"} games.
            {rowNote(f) ? ` ${rowNote(f)}.` : ""}
          </span>
          </span>
          <GapStrip row={f} scale={scale} label={`${SPORT[f.sport] ?? f.sport} ${MARKET[f.market] ?? f.market}`} />
        </li>
      ))}
    </ul>
    <div className={`mt-1 pl-[14px] ${row}`}><span className="hidden sm:block" /><GapAxis scale={scale} /></div>
    </div>
  );
}

export function HomeVerdictRows({ figures }: { figures: CanonicalFigure[] }) {
  if (!figures.length) {
    return <p className="text-sm text-stale">docs/evidence/CANONICAL_FIGURES.json not staged on this clone.</p>;
  }
  return (
    <ul className="m-0 grid list-none gap-px border border-border bg-border p-0 md:grid-cols-3" aria-label="Pregame against the devigged close">
      {figures.map((f) => {
        const q = qualifier(f);
        const note = rowNote(f);
        const why = "text-foreground underline underline-offset-2";
        return (
          <li key={f.key} className="metric bg-card p-3" data-key={f.key}>
            <div className="text-xs text-muted-foreground">
              {SPORT[f.sport] ?? f.sport} {f.market}, pregame vs devigged close
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground">{plainVerdict(f).replace(/^./, (c) => c.toUpperCase())}</div>
            {note && (
              <div className="mt-1 text-xs text-muted-foreground" data-role="note">
                {note}.{" "}
                {f.sport === "soccer"
                  ? <a href={githubDoc("docs/KNOWN_LIMITATIONS.md")} className={why}>Known limitations</a>
                  : <Link href="/methodology/#devig" className={why}>Where the price comes from</Link>}
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              {/* VerdictLabel throws on a non-packet word, so a stray artifact verdict fails the build. */}
              <span data-role="verdict"><VerdictLabel verdict={f.verdict as PacketVerdict} qualifier={false} /></span>
              {q && <span data-role="qualifier"><VerdictLabel verdict={q} qualifier={false} /></span>}
            </div>
            <div className="mt-1 font-data text-sm tabular text-foreground">
              Brier {(f.model?.toFixed(4) ?? "--")} model vs {(f.close?.toFixed(4) ?? "--")} close
              <span className="text-muted-foreground"> (lower is better)</span>
            </div>
            <div className="font-data text-xs tabular text-muted-foreground">
              gap <span data-role="gap">{f.gap != null ? f4(f.gap) : "--"}</span>{" "}
              <span data-role="interval">
                {f.ci95 ? `95% CI [${f4(f.ci95[0])}, ${f4(f.ci95[1])}]` : "no interval"}
              </span>
            </div>
            <div className="font-data text-xs text-muted-foreground">
              <span data-role="n">n = {f.n?.toLocaleString("en-US") ?? "--"} games</span> &middot;{" "}
              <span data-role="asof">as of {f.as_of}</span>
              <span data-role="receipt">
                <ReceiptChip sourceArtifact={f.source} asOf={f.as_of} verified="edge_claimed:false"
                  verdict={f.verdict} n={f.n ?? null} ci={f.ci95 ?? null} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
