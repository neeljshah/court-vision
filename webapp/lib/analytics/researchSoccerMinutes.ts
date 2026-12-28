import { field } from "./labHelpers";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

type Bucket = {
  minute_lo: number; minute_hi: number; n: number | null;
  mean_p?: number | null; mean_y?: number | null; ece?: number | null;
};
export type MinutePack = {
  as_of?: string;
  n_rows: number | null;
  minute_ece: { n: number | null; overall_weighted_ece: number | null; buckets: Bucket[] };
};

function count(value: number | null) {
  return value !== null && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function fraction(value?: number | null) {
  return typeof value === "number" && value >= 0 && value <= 1 ? value : null;
}

export function minuteAnalysis(pack: MinutePack): ResearchAnalysis {
  const { buckets } = pack.minute_ece;
  const included = count(pack.minute_ece.n), total = count(pack.n_rows);
  const overall = fraction(pack.minute_ece.overall_weighted_ece);
  const consistent = included !== null && included > 0 && (total === null || included <= total)
    && buckets.every(b => count(b.n) !== null) && buckets.reduce((sum, b) => sum + (b.n ?? 0), 0) === included;
  const rows = buckets.map((bucket, index): ResearchRow => {
    const n = count(bucket.n), lo = bucket.minute_lo, hi = bucket.minute_hi;
    const share = consistent && n !== null ? n / included : null;
    const forecast = n === 0 ? null : fraction(bucket.mean_p);
    const outcome = n === 0 ? null : fraction(bucket.mean_y);
    const gap = n === 0 ? null : fraction(bucket.ece);
    const path = `minute_ece.buckets[${index}]`;
    return {
      id: `Published minute buckets-${index}`, label: `${lo}-${hi - 1} minutes`, group: "Published minute buckets",
      values: {
        signed_gap: forecast !== null && outcome !== null ? Number((outcome - forecast).toFixed(6)) : null,
        support_share: share, mean_p: forecast, mean_y: outcome, ece: gap, n,
        contribution: gap !== null && share !== null ? share * gap : null,
      },
      bindingValues: {
        minute_lo: lo, minute_hi: hi, included, total, overall_weighted_ece: overall,
      },
      sourcePaths: [
        ...["minute_lo", "minute_hi", "mean_p", "mean_y", "ece", "n"].map(key => path + "." + key),
        "minute_ece.n", "minute_ece.overall_weighted_ece", "n_rows",
      ],
      note: `The source range ${lo}-${hi} minutes includes minute ${lo} and excludes minute ${hi}.`,
    };
  });
  const coverage = consistent && total !== null
    ? `${included.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} rows (${(100 * included / total).toFixed(2)}%) enter the calculation. The snapshot does not break down the ${(total - included).toLocaleString("en-US")} exclusions by reason.`
    : "Complete minute coverage is unavailable.";
  return {
    id: "soccer-minute-calibration-support", title: "Minute-Bucket Calibration Support",
    sport: "soccer", category: "Outcome calibration", source: "soccer_calibration_pack",
    status: "Descriptive", novelty: "Derived analysis", asOf: pack.as_of,
    description: "Compare each minute range's absolute gap with its contribution to the full weighted gap. A range with more observations carries more weight.",
    scope: `${coverage} The revised international soccer sample spans 27 games. Rows need a recorded model probability and a readable minute from 0 through 90. Exact match dates and game counts by range are unavailable here.`,
    caveat: "Rows repeat within matches. Draws score 0.5. A team-side or outcome-label issue remains possible. These gaps describe the recorded sample and cannot establish a time effect or forecast quality in other matches.",
    fields: [
      field("signed_gap", "Outcome minus forecast", "pp"), field("support_share", "Share of bucket rows", "percent"),
      field("mean_p", "Mean forecast", "percent"), field("mean_y", "Mean outcome score", "percent"),
      field("ece", "Published absolute gap", "pp"), field("n", "Rows", "number", 0),
      field("contribution", "Weighted contribution", "pp"),
    ],
    rows, minuteSummary: { coverage, weightedGap: overall },
    formula: "Share = n / included. Contribution = share x ece. Signed gap = mean_y - mean_p.",
    interpretation: "The source groups rows by match minute. This can hide differences within forecast probability bands. The ece field is the absolute gap before rounding. Subtracting the displayed means can differ by 0.01 percentage points. Contributions use published gaps, so their sum may differ slightly from the published weighted total.",
    bindings: [
      { operand: "mean_p", sourcePath: "minute_ece.buckets[].mean_p", valueKey: "mean_p", label: "Mean forecast" },
      { operand: "mean_y", sourcePath: "minute_ece.buckets[].mean_y", valueKey: "mean_y", label: "Mean outcome score" },
      { operand: "ece", sourcePath: "minute_ece.buckets[].ece", valueKey: "ece", label: "Published absolute gap" },
      { operand: "n", sourcePath: "minute_ece.buckets[].n", valueKey: "n", label: "Rows in range" },
      { operand: "included", sourcePath: "minute_ece.n", valueKey: "included", label: "All included rows" },
    ],
    references: [
      { title: "CourtVision minute grouping and weighting", url: "https://github.com/neeljshah/court-vision/blob/ae113466aff23787eaabdc50e731d8065e49f097/scripts/platformkit/analytics_showcase/soccer_calibration_pack.py#L35-L59" },
      { title: "Soccer outcome scoring and sample limits", url: "https://github.com/neeljshah/court-vision/blob/ae113466aff23787eaabdc50e731d8065e49f097/docs/evidence/calibration-decomposition.md#L54-L60" },
      { title: "Guo et al. (2017), calibration grouped by confidence", url: "https://proceedings.mlr.press/v70/guo17a.html" },
    ],
  };
}
