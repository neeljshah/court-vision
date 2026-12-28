import { field, labRows } from "./labHelpers";
import { pitchLabel } from "./labPitchProfiles";
import { velocityShape } from "./researchMultisportHelpers";
import type { ResearchAnalysis } from "./researchTypes";

type Count = { pitch_type: string; n: number | null };
type Snapshot = {
  n_pitches: number | null;
  pitch_type_distribution: Count[];
  velo_percentiles_by_pitch_type: (Count & { p10: number | null; p50: number | null; p90: number | null })[];
};

const count = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0;
const format = (n: number) => n.toLocaleString("en-US");

function coverage(pack: Snapshot) {
  const { n_pitches: total, pitch_type_distribution: mix, velo_percentiles_by_pitch_type: speeds } = pack;
  const sizes = new Map(mix.map(r => [r.pitch_type, r.n]));
  const codes = new Set(speeds.map(r => r.pitch_type));
  if (!count(total) || total === 0 || sizes.size !== mix.length || codes.size !== speeds.length ||
    mix.some(r => !count(r.n)) || mix.reduce((sum, r) => sum + r.n!, 0) !== total ||
    speeds.some(r => !count(r.n) || r.n < 20 || r.n > (sizes.get(r.pitch_type) ?? 0))) {
    return "Overall coverage is unavailable because the published counts do not reconcile.";
  }
  const measured = speeds.reduce((sum, r) => sum + r.n!, 0);
  const omitted = mix.filter(r => !codes.has(r.pitch_type));
  const gap = total - measured - omitted.reduce((sum, r) => sum + r.n!, 0);
  return [
    `The percentile rows cover ${format(measured)} of ${format(total)} pitches (${(100 * measured / total).toFixed(2)}%).`,
    omitted.length ? `Codes without a percentile row include ${omitted.map(r => `${r.pitch_type} (${format(r.n!)} pitches)`).join(", ")}. Their speed counts are unknown.` : "",
    gap ? `Among the included codes, ${format(gap)} pitches lack a release speed.` : "",
  ].filter(Boolean).join(" ");
}

export function velocityAnalysis(pack: Snapshot): ResearchAnalysis {
  const inputs = [
    field("p10", "10th percentile", "mph", 1), field("p50", "Median", "mph", 1),
    field("p90", "90th percentile", "mph", 1), field("n", "Recorded speeds", "number", 0),
  ];
  const fields = [
    field("spread", "P90-P10 span", "mph", 1), ...inputs,
    field("asymmetry", "Tail asymmetry", "mph", 1), field("upperShare", "Upper-tail share", "percent"),
  ];
  const records = pack.velo_percentiles_by_pitch_type.map(row => {
    const n = count(row.n) ? row.n : null;
    const shape = velocityShape(n !== null && n >= 20 ? row : {});
    const note = shape.spread === null ? "Span unavailable. Check the sample size and percentile order."
      : `p10 ${row.p10}, p50 ${row.p50}, p90 ${row.p90} mph, n=${n}.`;
    return { ...row, n, ...shape, note: `${pitchLabel(row.pitch_type)}. ${note}` };
  });
  const path = "velo_percentiles_by_pitch_type";
  return {
    id: "mlb-velocity-shape", title: "Pitch Velocity Shape", sport: "mlb", category: "Pitch matchup context",
    source: "statcast_showcase", status: "Descriptive", novelty: "Derived analysis", fields,
    description: "Compare median release speeds and the distance between the 10th and 90th percentiles by pitch type.",
    scope: `Local 2025 Statcast pull. Exact dates are unavailable. ${coverage(pack)} The source requires a recorded pitch type and speed, with at least 20 speeds per type.`,
    caveat: "The percentiles pool pitchers, parks, roles and dates. Small samples can give unstable ranges. These summaries cannot establish an individual pitcher's consistency or predict a matchup.",
    formula: "Span = p90 - p10. Asymmetry = (p90 - p50) - (p50 - p10). Upper-tail share = (p90 - p50) / span when span is positive.",
    interpretation: "Positive asymmetry means the span extends farther above the median than below it. Upper-tail share measures the fraction of the span above the median. It does not count pitches. The source rounds each percentile to 0.1 mph before these calculations.",
    rows: labRows(records, fields, "pitch_type", "2025 pitch types").map((row, i) => ({
      ...row, sourcePaths: inputs.map(input => `${path}[${i}].${input.key}`),
    })),
    bindings: inputs.map(({ key, label }) => ({ operand: key, label, valueKey: key, sourcePath: `${path}[].${key}` })),
    references: [
      { title: "Statcast pitch type and release speed", url: "https://baseballsavant.mlb.com/csv-docs" },
      { title: "MLB velocity definition", url: "https://www.mlb.com/glossary/statcast/velocity" },
      { title: "CourtVision sample and percentile calculation", url: "https://github.com/neeljshah/court-vision/blob/b0e57fb0af0afb9bbc8ec6c4addd0fde32dedb4d/scripts/platformkit/analytics_showcase/statcast_showcase.py#L71-L90" },
    ],
  };
}
