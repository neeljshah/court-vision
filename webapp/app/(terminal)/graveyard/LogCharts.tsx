// LogCharts.tsx -- three charts of the forecast-signal test log (reject_graveyard.json): which
// check rejected the idea, rows by sport, and rejections by week. Server component.
import { Panel, PanelHead } from "@/components/ui/terminal";
import { BarRows } from "@/components/evidence/BarRows";

export type LogCounts = {
  full_history_row_count?: number;
  reject_row_count?: number;
  rejects_by_reason_category?: Record<string, number>;
  history_rows_by_sport?: Record<string, number>;
  cumulative_rejects_over_time?: Array<{ date: string; rejects_that_day: number }>;
};

/** Plain names for the reason keys of reject_graveyard.py, with what the check asks. */
const REASON: Record<string, [string, string?]> = {
  asof_reclaim_sweep: ["as-of feature sweeps", "rebuilt with only what was known at the time, then tested again"],
  prescreen_delta: ["held-out pre-screen", "a first quick check on data kept apart"],
  wf_ablation: ["folds or ablation", "must help in each period, and on top of the full model"],
  seed_stability: ["random-seed stability", "must not depend on a random number"],
  calibration_only_unproven: ["calibration only", "no comparison with a market price"],
  discovered_transform: ["found transforms", "formulas proposed by a search"],
  sealed_holdout: ["sealed hold-out", "scored once on data kept closed"],
  conformal_width: ["interval width", "about the width of a forecast range"],
  cross_corpus_adjudication: ["second data set", "must also hold on other data"],
  planted_null: ["planted-null control", "compared with a signal known to be empty"],
  other: ["other"],
};
const SPORT: Record<string, string> = { nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis" };
const n = (v: number) => v.toLocaleString("en-US");

/** The Monday of an ISO day, in UTC. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function LogCharts({ log }: { log: LogCounts }) {
  const reasons = Object.entries(log.rejects_by_reason_category ?? {}).sort((a, b) => b[1] - a[1]);
  const sports = Object.entries(log.history_rows_by_sport ?? {}).sort((a, b) => b[1] - a[1]);
  const days = log.cumulative_rejects_over_time ?? [];
  const weeks = new Map<string, number>();
  for (const d of days) weeks.set(weekOf(d.date), (weeks.get(weekOf(d.date)) ?? 0) + d.rejects_that_day);
  const total = log.reject_row_count ?? 0;
  const oneSweep = reasons.length > 0 && reasons[0][1] > total / 2;
  return (
    <>
      {reasons.length > 0 && (
        <Panel>
          <PanelHead title="which check rejected the idea" />
          <div className="p-4">
            <BarRows chart={{
              title: oneSweep ? `One kind of check accounts for most rejections: ${n(reasons[0][1])} of ${n(total)}` : "Rejections by the check that recorded them",
              unit: "Number of rows in the test log",
              rows: reasons.map(([k, v]) => ({ label: REASON[k]?.[0] ?? k, note: REASON[k]?.[1], bars: [{ value: v, text: n(v) }] })),
              caption: `${n(total)} rows that rejected an idea or put it aside. The sweeps test many ideas again and again, so the long bar counts re-tests, not separate ideas. The kinds are read from the free text of each row.`,
            }} />
          </div>
        </Panel>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {sports.length > 0 && (
          <Panel>
            <PanelHead title="the test log, by sport" />
            <div className="p-4">
              <BarRows chart={{
                title: `Most tests were run on ${SPORT[sports[0][0]] ?? sports[0][0]} data`,
                unit: "Number of rows, passes and rejections together",
                rows: sports.map(([k, v]) => ({ label: SPORT[k] ?? k, bars: [{ value: v, text: n(v) }] })),
                caption: `${n(log.full_history_row_count ?? 0)} rows, repeats included. The public file does not split the rejections by sport.`,
              }} />
            </div>
          </Panel>
        )}
        {weeks.size > 0 && (
          <Panel>
            <PanelHead title="the test log, by week" />
            <div className="p-4">
              <BarRows chart={{
                title: "When the rejections were recorded",
                unit: "Number of rejections in the week that starts on the date",
                rows: [...weeks].map(([w, v]) => ({ label: w, bars: [{ value: v, text: n(v) }] })),
                caption: `${days[0].date} to ${days[days.length - 1].date}. Weeks without a rejection are not drawn. Dates are when a result was written down.`,
              }} />
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
