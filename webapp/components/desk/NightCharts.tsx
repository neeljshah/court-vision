// NightCharts.tsx -- the paper record drawn night by night. Plain bars in neutral ink: a count
// of simulated fills is neither good nor bad. No server import, so /paper-trading/ (a client
// page) and /desk/ (server) share it. PAPER ONLY: counts, never a sum of money.

import type { LedgerNight } from "./paperLedger.server";

const width = (v: number, max: number) => `${max > 0 ? (100 * v) / max : 0}%`;
const Key = ({ cls, children }: { cls: string; children: string }) => (
  <span><span aria-hidden className={`mr-1.5 inline-block h-2.5 w-2.5 ${cls}`} />{children}</span>
);
const KNOWN = "bg-foreground/70";
const UNKNOWN = "border border-foreground/60 bg-transparent";

/** One bar per ledger night: fills with a known outcome, then fills without one. */
export function LedgerNightsChart({ ledger }: { ledger: LedgerNight[] }) {
  if (!ledger.length) return null;
  const top = ledger.reduce((a, n) => (n.fills > a.fills ? n : a));
  const total = ledger.reduce((a, n) => a + n.fills, 0);
  const settled = ledger.reduce((a, n) => a + n.settled, 0);
  return (
    <figure className="px-3 py-3" data-testid="ledger-nights-chart">
      <p className="text-sm font-semibold text-foreground">
        {total} simulated fills in {ledger.length} nights; the busiest night, {top.date}, had {top.fills}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Key cls={KNOWN}>outcome known</Key>
        <Key cls={UNKNOWN}>no outcome when the night was written</Key>
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {ledger.map((n) => (
          <li key={n.date} className="grid grid-cols-[5.5rem_1fr] items-center gap-x-2 text-xs sm:grid-cols-[5.5rem_1fr_14rem]">
            <span className="font-data text-muted-foreground">{n.date}</span>
            <span aria-hidden className="flex h-3.5 border-l border-border">
              <span className={KNOWN} style={{ width: width(n.settled, top.fills) }} />
              {n.unsettled ? <span className={UNKNOWN} style={{ width: width(n.unsettled, top.fills) }} /> : null}
            </span>
            <span className="col-start-2 font-data text-foreground sm:col-start-3">
              {n.fills === 0 ? "0 fills" : `${n.fills} fills: ${n.settled} known, ${n.unsettled} not`}
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        Number of simulated fills per night. Only nights with a row in the paper ledger are drawn; the calendar has
        gaps. {settled} known outcomes are too few to judge the model, and a long bar is not a better forecast.
      </figcaption>
    </figure>
  );
}

export type QuoteLifeNight = { date: string; five: number; thirty: number; quotes: number };

/** One-contract fills per night at the two quote lives. `missing` names the nights without a receipt. */
export function QuoteLifeChart({ rows, missing, ledger }: { rows: QuoteLifeNight[]; missing: string[]; ledger: LedgerNight[] }) {
  if (!rows.length) return <p className="px-3 py-2 text-xs text-stale">No night in this export has a published fill receipt, so there is no chart.</p>;
  const both = rows.flatMap((r) => ledger.filter((n) => n.date === r.date).map((n) => n.fills === r.five));
  const same = both.filter(Boolean).length;
  const max = Math.max(...rows.map((r) => Math.max(r.five, r.thirty)));
  const five = rows.reduce((a, r) => a + r.five, 0);
  const thirty = rows.reduce((a, r) => a + r.thirty, 0);
  return (
    <figure className="px-3 py-3" data-testid="quote-life-chart">
      <p className="text-sm font-semibold text-foreground">
        Over {rows.length} nights, one-contract quotes left up 30 seconds were credited {thirty.toLocaleString("en-US")} fills; quotes left up 5 seconds, {five.toLocaleString("en-US")}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Key cls={KNOWN}>30-second quotes</Key>
        <Key cls={UNKNOWN}>5-second quotes</Key>
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.date} className="grid grid-cols-[5.5rem_1fr] items-center gap-x-2 text-xs sm:grid-cols-[5.5rem_1fr] lg:grid-cols-[5.5rem_1fr_20rem]">
            <span className="font-data text-muted-foreground">{r.date}</span>
            <span aria-hidden className="flex flex-col gap-0.5 border-l border-border">
              <span className={`h-2 ${KNOWN}`} style={{ width: width(r.thirty, max) }} />
              <span className={r.five ? `h-2 ${UNKNOWN}` : "h-2"} style={{ width: width(r.five, max) }} />
            </span>
            <span className="col-start-2 font-data text-foreground lg:col-start-3 lg:whitespace-nowrap">
              {r.thirty} at 30 s, {r.five} at 5 s; {r.quotes.toLocaleString("en-US")} quotes
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        One-contract fills credited per night by replaying the quotes against recorded trades, with no delay assumed; a real
        quote would be slower. The quote count is the receipt&apos;s total for the night. More fills is not better: a
        quote that stays up longer is also easier to hit after the price has moved.
        {both.length ? ` The 5-second count equals the paper ledger's count on ${same} of the ${both.length} nights that are in both.` : ""}
        {missing.length ? ` Not drawn, because no fill receipt is published: ${missing.join(", ")}.` : ""}
      </figcaption>
    </figure>
  );
}

type Night = { date: string; status: string | null; reasons: string[] | null };

/** Every calendar day from the first night to the last, so a missing night is visible. */
export function calendarDays(nights: Night[]): { date: string; night: Night | null }[] {
  const dates = nights.map((n) => n.date).sort();
  if (!dates.length) return [];
  const out: { date: string; night: Night | null }[] = [];
  const end = Date.parse(`${dates[dates.length - 1]}T00:00:00Z`);
  for (let t = Date.parse(`${dates[0]}T00:00:00Z`); t <= end; t += 86_400_000) {
    const date = new Date(t).toISOString().slice(0, 10);
    out.push({ date, night: nights.find((n) => n.date === date) ?? null });
  }
  return out;
}

export function NightCalendar({ nights, words }: { nights: Night[]; words: ReadonlyArray<readonly [code: string, words: string]> }) {
  const days = calendarDays(nights);
  if (!days.length) return <p className="px-3 py-2 text-xs text-stale">The export lists no nights, so there is no calendar.</p>;
  const complete = days.filter((d) => d.night?.status === "COMPLETE").length;
  const none = days.filter((d) => !d.night).length;
  const why = new Map<string, number>();
  for (const n of nights) for (const r of new Set(n.reasons ?? [])) why.set(r, (why.get(r) ?? 0) + 1);
  const reasons = [...why.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const most = reasons[0]?.[1] ?? 0;
  return (
    <div className="px-3 py-3" data-testid="night-calendar">
      <p className="text-sm font-semibold text-foreground">
        Every step finished on {complete} of {days.length} days; {none} days have no record at all
      </p>
      <ol className="mt-2 grid grid-cols-4 gap-1 text-xs sm:grid-cols-7">
        {days.map(({ date, night }) => (
          <li key={date} className={`flex flex-col border px-1.5 py-1 ${night?.status === "COMPLETE" ? "border-foreground bg-surface-2" : night ? "border-border" : "border-dashed border-border"}`}>
            <span className="font-data text-foreground">{date.slice(5)}</span>
            <span className="text-muted-foreground">{night?.status === "COMPLETE" ? "complete" : night ? (night.status ?? "not stated").toLowerCase() : "no record"}</span>
          </li>
        ))}
      </ol>
      {reasons.length ? (
        <>
          <h3 className="mt-4 text-xs font-semibold text-foreground">Why nights were partial</h3>
          <ul className="mt-1 flex flex-col gap-1.5">
            {reasons.map(([code, n]) => (
              <li key={code} className="grid grid-cols-[1fr_2.5rem] items-center gap-x-2 text-xs sm:grid-cols-[22rem_1fr_2.5rem]">
                <span className="text-muted-foreground">{words.find(([c]) => c === code)?.[1] ?? code}</span>
                <span aria-hidden className="col-span-2 row-start-2 h-2 sm:col-span-1 sm:row-start-auto">
                  <span className={`block h-full ${KNOWN}`} style={{ width: width(n, most) }} />
                </span>
                <span className="text-right font-data text-foreground">{n}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        One tile per calendar day, {days[0].date} to {days[days.length - 1].date}. The bars count nights with each
        reason; one night can have several. This is about whether my programs ran on one computer, not about
        the forecasts.
      </p>
    </div>
  );
}
