// IntervalGroup.tsx -- scored comparisons as a mark with its 95% interval, model minus market,
// on one shared scale, or on two when the narrow intervals would shrink to a dot beside the wide
// ones. Server component; used by /receipts/ and /desk/model-cards/. The caller
// passes numbers it read from a file; nothing is typed here. Import by path.

import { FIGURES } from "@/lib/figures";

const FLOOR = FIGURES.forward_cell_floor_games.value;

export type IntervalRow = { label: string; n: number; delta: number; lo: number; hi: number; index: number };

const signed = (v: number, d: number) => `${v > 0 ? "+" : ""}${v.toFixed(d)}`;

/** What the group shows, counted from its own rows. A row under the floor counts as small whatever its interval. */
export function groupFinding(rows: IntervalRow[]): string {
  const small = rows.filter((r) => r.n < FLOOR).length;
  const big = rows.filter((r) => r.n >= FLOOR);
  const zero = big.filter((r) => r.lo <= 0 && r.hi >= 0).length;
  const worse = big.filter((r) => r.lo > 0).length;
  const lower = big.filter((r) => r.hi < 0).length;
  return [
    `${zero} of ${rows.length} rows cannot tell the model from the market`,
    worse ? `the market did better in ${worse}` : "",
    lower ? `the model had the lower error in ${lower}, which is not a result against the market` : "",
    small ? `${small} ${small === 1 ? "has" : "have"} fewer than ${FLOOR} games` : "",
  ].filter(Boolean).join("; ");
}

const reachOf = (rows: IntervalRow[]) => Math.max(...rows.flatMap((r) => [Math.abs(r.lo), Math.abs(r.hi)]));

/** One group, or two when some rows stay within a sixth of the widest row's reach: each then gets its own scale. */
export function scaleGroups(rows: IntervalRow[]): IntervalRow[][] {
  const cut = reachOf(rows) / 6;
  const groups = [rows.filter((r) => reachOf([r]) <= cut), rows.filter((r) => reachOf([r]) > cut)];
  return groups.filter((g) => g.length);
}

export function IntervalGroup({ title, rows, digits, limit }: { title: string; rows: IntervalRow[]; digits: number; limit: string }) {
  if (!rows.length) return null;
  const groups = scaleGroups(rows);
  return (
    <figure className="border-b border-border px-3 py-3 last:border-0" data-testid={`intervals-${title}`}>
      <p className="text-sm font-semibold text-foreground">{title}: {groupFinding(rows)}</p>
      {groups.map((g, i) => (
        <div key={i} className={i ? "mt-4" : undefined}>
          {groups.length > 1 ? <p className="mt-2 text-xs text-foreground">{i ? "Wide intervals, on a coarser scale" : "Narrow intervals, on a finer scale"}</p> : null}
          <Scale rows={g} digits={digits} />
        </div>
      ))}
      <figcaption className="mt-2 max-w-3xl leading-relaxed text-xs text-muted-foreground">
        {title} difference, model minus market, with its 95% interval; n is the number of games. Hollow marks with a
        dashed line have fewer than {FLOOR} games. {groups.length > 1 ? "The two parts have different scales, so compare lengths only within a part. " : ""}{limit}
      </figcaption>
    </figure>
  );
}

function Scale({ rows, digits }: { rows: IntervalRow[]; digits: number }) {
  const reach = reachOf(rows) * 1.04;
  const at = (v: number) => `${50 + (50 * v) / reach}%`;
  return (
    <>
      <div className="mt-2 grid gap-x-3 text-xs sm:grid-cols-[14rem_1fr_13rem]">
        <span className="hidden sm:block" />
        <span className="flex justify-between text-muted-foreground"><span>model better</span><span>model worse</span></span>
        <span className="hidden sm:block" />
      </div>
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.index} className="grid gap-x-3 border-t border-border/50 py-1.5 text-xs sm:grid-cols-[14rem_1fr_13rem] sm:items-center">
            <span className="text-foreground">{r.label} <span className="font-data text-muted-foreground">n={r.n.toLocaleString("en-US")}</span></span>
            <span aria-hidden className="relative block h-4">
              <span className="absolute inset-y-0 left-1/2 border-l border-foreground/50" />
              <span className={`border-t-2 top-1/2 absolute ${r.n < FLOOR ? "border-dashed border-muted-foreground" : "border-foreground"}`}
                style={{ left: at(r.lo), width: `${(50 * (r.hi - r.lo)) / reach}%` }} />
              <span className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-2 rounded-full ${r.n < FLOOR ? "border-muted-foreground bg-card" : "border-foreground bg-foreground"}`}
                style={{ left: at(r.delta) }} />
            </span>
            <span className="font-data text-muted-foreground sm:text-right">{signed(r.delta, digits)} [{signed(r.lo, digits)}, {signed(r.hi, digits)}]</span>
          </li>
        ))}
      </ul>
      <div aria-hidden className="grid gap-x-3 font-data text-[11px] text-muted-foreground sm:grid-cols-[14rem_1fr_13rem]">
        <span className="hidden sm:block" />
        <span className="flex justify-between border-t border-border pt-0.5"><span>{signed(-reach, digits)}</span><span>0</span><span>{signed(reach, digits)}</span></span>
      </div>
    </>
  );
}
