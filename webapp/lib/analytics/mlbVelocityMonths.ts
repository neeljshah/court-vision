export const velocityMonths = ["Apr", "May", "Jun", "Jul", "Aug", "Sep"] as const;
type Month = { month: number; median_velo: number | null; n: number | null };
type Series = { pitch_type: string; months: Month[] };
export type VelocitySnapshot = {
  n_analyzed: number;
  floors: { band_share_min_pitches_per_type: number; drift_min_pitches_per_cell: number };
  velo_band_shares_by_pitch_type: Array<{
    pitch_type: string; n: number; median_velo: number; band_share_pct: Record<string, number>;
  }>;
  monthly_drift_by_pitch_type: Series[];
};

/** Match codes and calendar months explicitly. A shorter series has different endpoints. */
export function velocityWindow(data: VelocitySnapshot, code: string) {
  const index = data.monthly_drift_by_pitch_type.findIndex(series => series.pitch_type === code);
  const cells = data.monthly_drift_by_pitch_type[index]?.months ?? [];
  const sourcePaths: string[] = [];
  const values: Record<string, number | null> = {};
  const speeds: number[] = [];
  let pitches = 0;
  velocityMonths.forEach((month, offset) => {
    const cellIndex = cells.findIndex(cell => cell.month === 4 + offset);
    const cell = cells[cellIndex];
    if (cell) sourcePaths.push(`monthly_drift_by_pitch_type[${index}].months[${cellIndex}]`);
    const count = cell?.n;
    const n = count != null && Number.isInteger(count) && count >= data.floors.drift_min_pitches_per_cell ? count : null;
    const speed = n !== null && Number.isFinite(cell?.median_velo) ? cell.median_velo : null;
    values[month.toLowerCase() + "_n"] = n;
    values[month.toLowerCase() + "_mph"] = speed;
    if (speed !== null && n !== null) {
      speeds.push(speed);
      pitches += n;
    }
  });
  const full = speeds.length === velocityMonths.length;
  values.apr_sep_change = full ? Number((speeds[5] - speeds[0]).toFixed(1)) : null;
  values.six_month_range = full ? Number((Math.max(...speeds) - Math.min(...speeds)).toFixed(1)) : null;
  const note = speeds.length
    ? `Monthly medians cover ${pitches.toLocaleString("en-US")} pitches across ${speeds.length} of 6 months.`
    : "No monthly medians published for April to September.";
  return { values, sourcePaths, note };
}
