// IntervalChart.tsx -- every /receipts/ row with a market comparison as a mark and its 95%
// interval, model minus market. Brier and CRPS are different units, so each has its own scale.
// Server component; every number is parsed from webapp/public/receipts.json.

import { IntervalGroup, type IntervalRow } from "@/components/depth/IntervalGroup";
import { FAILED_CORPUS, parseDelta } from "./ledger";

type Row = { sport_market: string; checkpoint: string; model: string; delta_ci: string; n: number | string };
const words = (s: string) => s.replace(/[|_/]/g, " ");

export function intervalRows(rows: ReadonlyArray<Row>, metric: "Brier" | "CRPS"): IntervalRow[] {
  return rows.flatMap((r, index) => {
    const d = parseDelta(r.delta_ci);
    return d && r.model.includes(metric)
      ? [{ label: `${words(r.sport_market)}, ${words(r.checkpoint)}`, n: Number(r.n), delta: d.delta, lo: d.ci[0], hi: d.ci[1], index }] : [];
  });
}

export function IntervalChart({ rows }: { rows: ReadonlyArray<Row> }) {
  return (
    <>
      <IntervalGroup title="Brier" rows={intervalRows(rows, "Brier")} digits={3}
        limit={`Rows from the same sport share games, so they are not separate tests. The soccer in-game rows use ${FAILED_CORPUS}.`} />
      <IntervalGroup title="CRPS" rows={intervalRows(rows, "CRPS")} digits={2}
        limit={`The MLB in-game rows use ${FAILED_CORPUS}. The market price in them can also be up to 10 minutes old, so a lower model error there may only reflect newer information.`} />
    </>
  );
}
