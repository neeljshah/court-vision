// CalibrationIntro -- the calibration page's one-paragraph pregame verdict, generated from the same
// CANONICAL_FIGURES rows as the verdict table so a canonical change can never leave the prose
// stale. Each clause is sport, market and the packet verdict in plain words (the code stays in the
// title). Clauses that repeat (the two NBA devig variants) print once; a devig variant with a
// different verdict would print as its own clause. A row whose 95% interval includes zero prints
// CANNOT_TELL.
import { Fragment } from "react";
import { Term, type PacketVerdict } from "@/components/evidence";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";
import { PlainVerdict, SPORT, verdictRows } from "./CalibrationVerdictTable";

export type VerdictClause = { key: string; sport: string; market: string; verdict: PacketVerdict; cannotTell: boolean };

export const CANNOT_TELL = "cannot tell (the interval includes zero)";
const includesZero = (f: CanonicalFigure) => f.ci95 != null && f.ci95[0] <= 0 && f.ci95[1] >= 0;

/** One clause per distinct sport x market x verdict, in the rows' order (largest n first). */
export function verdictClauses(rows: CanonicalFigure[]): VerdictClause[] {
  const seen = new Set<string>();
  const out: VerdictClause[] = [];
  for (const f of rows) {
    const sport = SPORT[f.sport] ?? f.sport;
    const verdict = f.verdict as PacketVerdict;
    const id = `${sport} ${f.market} ${verdict}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ key: f.key, sport, market: f.market, verdict, cannotTell: includesZero(f) });
  }
  return out;
}

function Clauses({ rows }: { rows: CanonicalFigure[] }) {
  return (
    <>
      {verdictClauses(rows).map((c, i) => (
        <Fragment key={c.key}>
          {i ? "; " : ""}{c.sport} {c.market}:{" "}
          {c.cannotTell ? CANNOT_TELL : <PlainVerdict verdict={c.verdict} />}
        </Fragment>
      ))}
    </>
  );
}

export function CalibrationIntro({ figures }: { figures: CanonicalFigure[] }) {
  const rows = verdictRows(figures);
  const pregame = rows.filter((f) => f.n_unit !== "games");
  return (
    <p className="calibration-intro" data-testid="calibration-intro">
      Verdict. Before the game, against the <Term id="devigged-close">closing price with the margin removed</Term>: <Clauses rows={pregame} />.
      {rows.some((f) => f.key === "soccer_ou25_pregame_vs_close") ? " The soccer row is provisional: see note 1 under the table." : null}
      {" "}Every row of the verdict table is scored by <Term id="brier">Brier score</Term> (lower is better) and shows its number of games, 95% interval, date and source.
    </p>
  );
}
