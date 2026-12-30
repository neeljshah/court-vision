// /desk/execution -- maker-only paper quoting, quote pacing, fill realism,
// markouts and the latency ledger. Build-time read via desk.server.

import { loadDesk, refusalsFor, fmt, counts } from "@/lib/desk.server";
import { FILL_DIR, loadQuoteLife, receiptHref } from "@/components/desk/deskExtras.server";
import { loadPaperLedger } from "@/components/desk/paperLedger.server";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { DeskShell, NotAvailable, Section, T } from "@/components/desk/DeskShell";
import { QuoteLifeChart } from "@/components/desk/NightCharts";
import { RecorderMissing } from "@/components/desk/RecorderMissing";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/desk/execution/", {
  title: "Desk execution",
  description: "Paper only: maker-only quotes, fill realism, markouts and latency on the recorded tape.",
});

function PaceBar({ hours, max }: { hours: number; max: number }) {
  return (
    <div className="h-1.5 w-40 bg-surface-2">
      <div className="h-full bg-info" style={{ width: `${Math.round((100 * hours) / Math.max(max, 1e-9))}%` }} />
    </div>
  );
}

export default function DeskExecutionPage() {
  const desk = loadDesk();
  const ex = desk?.execution ?? null;
  const fr = ex?.fill_realism;
  const lat = ex?.latency;
  const eq = ex?.exec_quality;
  const arms = Object.entries(desk?.ingame?.arms ?? {});
  const maxH = Math.max(0, ...arms.map(([, a]) => a.quote_hours ?? 0));
  const dates = (desk?.record?.nights ?? []).map((n) => n.date);
  const fills = dates.flatMap((d) => loadQuoteLife(d) ?? []);

  return (
    <DeskShell desk={desk} title="Execution (paper)" active="/desk/execution">
      <OnThisPage links={[["quoting", "How it quotes"], ["pacing", "Hours quoted"], ["fills", "Fills, night by night"], ["one-night", "One night in detail"],
        ["markouts", "Price after a fill"], ["latency", "Delay"], ["quality", "Execution-quality receipt"]]} />

      <Section id="quoting" title="Maker-only quoting">
        <p className="px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
          The desk only ever rests one-contract maker bids on each side; it never takes liquidity and sends no
          orders. Every fill below is a counterfactual credit from replaying the paper quote against the captured
          trade prints. The tape has not passed qualification and the replay assumes zero delay, so these are
          simulated fill counts, never execution quality and not a result. The fee-netted markouts below are
          INSUFFICIENT at every horizon.
        </p>
      </Section>

      <Section id="pacing" title="Quote pacing (hours quoted per arm)" asOf={desk?.ingame?.date}
        source={desk?.ingame ? `docs/evidence/forward/live_shadow/${desk.ingame.date}.json` : null}>
        {arms.length ? (
          <T head={["arm", "quote hours", ""]}
            rows={arms.map(([a, v]) => [a, fmt(v.quote_hours, 2),
              v.quote_hours == null ? "-" : <PaceBar key="p" hours={v.quote_hours} max={maxH} />])} />
        ) : (
          <RecorderMissing night={desk?.date} what="quote hours" />
        )}
      </Section>

      <Section id="fills" title="Fills credited, night by night" asOf={fills[fills.length - 1]?.date} source={`${FILL_DIR}/`}>
        {desk?.record ? <QuoteLifeChart rows={fills} missing={dates.filter((d) => !fills.some((f) => f.date === d))} ledger={loadPaperLedger() ?? []} />
          : <NotAvailable refusals={refusalsFor(desk, "record")} />}
      </Section>

      <Section id="one-night" title={`Fill realism${fr ? ` (night ${fr.date})` : ""}`} asOf={fr?.date} source={fr?.source}>
        {fr ? (
          <>
            <T head={["quote life, s", "contracts", "quotes placed", "fills credited"]}
              rows={fr.grid_table.map((g) => [g.ttl_s, g.units, g.quotes_placed ?? "-", g.fills_credited ?? "-"])} />
            <p className="px-3 py-2 font-data text-[12px] text-faint">
              by side: {counts(fr.by_side)}; by fill basis: {counts(fr.by_fill_basis)};
              quote-life expiries {fr.quote_life_expiry ?? "-"}
            </p>
            <p className="px-3 pb-2 text-xs text-muted-foreground">
              Quote life is how long a quote stays up before it is withdrawn. &quot;through&quot; means a recorded trade
              went past the quote&apos;s price; &quot;touch_queue&quot; means trades at that price used up the queue ahead of it.
            </p>
          </>
        ) : <NotAvailable refusals={refusalsFor(desk, "execution.fill_realism")} />}
      </Section>

      <Section id="markouts" title="Markouts (fill realism; probability points x 100 per contract, fill-weighted; a diagnostic)" asOf={fr?.date} source={fr?.source}>
        <p className="px-3 pt-2 text-xs text-muted-foreground">
          A markout is the market price some seconds after the fill minus the fill price, with the fee taken off. INSUFFICIENT means too few fills to judge.
        </p>
        {fr ? (
          // Every horizon in the fill_realism receipts carries the verdict INSUFFICIENT; the export drops that field.
          <T head={["horizon s", "n", "mean", "verdict"]}
            rows={Object.entries(fr.markout_cents_by_horizon_s).map(([h, v]) => [h, v.n, fmt(v.mean, 2), "INSUFFICIENT"])} />
        ) : <NotAvailable refusals={refusalsFor(desk, "execution.fill_realism")} />}
        {refusalsFor(desk, "execution.markouts").length > 0 &&
          <NotAvailable refusals={refusalsFor(desk, "execution.markouts")} />}
      </Section>

      <Section id="latency" title="Latency ledger (first mid change minus game event, s)" source={lat?.source}>
        {lat?.pooled.some((p) => p.first_mid_change_minus_event_s?.n) ? (
          <T head={["sport", "feed", "games", "n", "p10", "p50", "p90", "p99", "book moved first"]}
            rows={lat.pooled.map((p) => {
              const q: Record<string, number> = p.first_mid_change_minus_event_s ?? {};
              return [p.sport, p.feed, p.games ?? "-", q.n ?? "-", q.p10 ?? "-", q.p50 ?? "-", q.p90 ?? "-",
                q.p99 ?? "-", p.book_moved_first_share == null ? "-" : fmt(p.book_moved_first_share, 3)];
            })} />
        ) : lat ? null : <NotAvailable refusals={refusalsFor(desk, "execution.latency")} />}
        {lat && lat.pooled.every((p) => !p.first_mid_change_minus_event_s?.n) ? (
          <p className="px-3 py-2 text-xs text-muted-foreground" data-testid="latency-empty">
            No table: the receipt covers {lat.pooled.map((p) => `${p.games ?? 0} ${p.sport} games (feed ${p.feed})`).join(", ")} but
            timed no game event, so there is no delay to report. Other nights are in{" "}
            <a className="underline" href={receiptHref("docs/evidence/forward/latency") ?? undefined}>the latency receipts</a>.
          </p>
        ) : null}
      </Section>

      <Section id="quality" title="Execution-quality receipt" source={eq?.source}>
        {eq ? (
          <div className="px-3 py-2 text-[12px]">
            <p className="font-data text-[12px] text-faint">
              days {(eq.days ?? []).join(", ")}; estimand {eq.estimand_version ?? "-"}; census: {counts(eq.census)}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mt-2">not verified</p>
            <ul className="list-disc pl-5 text-[12px] text-muted-foreground">
              {(eq.not_verified ?? []).map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        ) : <NotAvailable refusals={refusalsFor(desk, "execution.exec_quality")} />}
      </Section>
    </DeskShell>
  );
}
