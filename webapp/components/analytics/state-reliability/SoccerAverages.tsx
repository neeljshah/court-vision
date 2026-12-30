// SoccerAverages -- three published averages of the same soccer model's miss, side by side, each with
// the way its forecasts are grouped and how many it covers. Sources in public/data/showcase:
// calibration_by_market_type.json, state_conditioned_calibration.json, soccer_calibration_pack.json.
import { Depth, PlainTable } from "@/components/charts/PageDepth";
import { count, pct } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type ByMarket = { market_types: { soccer_match: { n_rows: number; model_ece: number }; mlb_moneyline: { model_ece: number; market_ece: number } } };
type ByState = { sports: { soccer_intl: { n_records: number; n_skipped_no_state_field: number; model_ece_n_weighted: number }; mlb: { n_skipped_no_state_field: number; model_ece_n_weighted: number; market_ece_n_weighted: number } } };
type Pack = { minute_ece: { n: number; overall_weighted_ece: number; buckets: unknown[] } };

export function SoccerAverages() {
  const { soccer_match: all, mlb_moneyline: mlbAll } = snapshot<ByMarket>("calibration_by_market_type").market_types;
  const { soccer_intl: state, mlb: mlbState } = snapshot<ByState>("state_conditioned_calibration").sports;
  const minutes = snapshot<Pack>("soccer_calibration_pack").minute_ece;
  const skipped = state.n_skipped_no_state_field;
  return (
    <Depth id="soccer-averages-h" title="Why the averages differ by page">
      <p>This site prints three figures for how far the soccer model sat from what happened. They measure the same model on the same recordings. They differ in how forecasts are grouped before the gap is averaged, and in which forecasts are counted.</p>
      <PlainTable title="International soccer, model only" head={["Forecasts grouped by", "Forecasts counted", "Average gap", "Where it is used"]} rows={[
        ["Forecast probability", count(all.n_rows), pct(all.model_ece), "Calibration page, in-play table"],
        ["Match phase and forecast probability", count(state.n_records - skipped), pct(state.model_ece_n_weighted), "This page"],
        ["Match phase only", count(minutes.n), pct(minutes.overall_weighted_ece), "Not used in the charts here"],
      ]} />
      <p>The {count(skipped)} forecasts missing from the last two rows carry no match minute. Grouping by phase alone lets a forecast that is too high cancel one that is too low inside the same phase, so it hides part of the miss. No interval is published for any of the three.</p>
      <p>MLB differs between the two pages for the same reasons. The calibration page groups by forecast probability: {pct(mlbAll.model_ece)} for the model and {pct(mlbAll.market_ece)} for the market. This page also splits by phase and leaves out {count(mlbState.n_skipped_no_state_field)} forecasts with no inning: {pct(mlbState.model_ece_n_weighted)} and {pct(mlbState.market_ece_n_weighted)}.</p>
    </Depth>
  );
}
