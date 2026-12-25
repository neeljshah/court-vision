import { field, snapshot } from "./labHelpers";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

type Entry = { name: string; n: number | null; raw_rate: number | null; shrunk_rate: number | null };
type Group = {
  key: string; label: string; pooled_mean: number | null; kappa: number | null;
  n_entities: number | null; biggest_regressors: Entry[];
};
type Snapshot = { observation_window: { as_of: string; seasons: string }; groups: Group[] };

const rate = (x: number | null) => x !== null && Number.isFinite(x) && x >= 0 && x <= 1 ? x : null;
const count = (x: number | null) => x !== null && Number.isSafeInteger(x) && x > 0 ? x : null;

export function shrinkageRows(groups: Group[]): ResearchRow[] {
  const rows: ResearchRow[] = [];
  groups.forEach((group, i) => {
    const kappa = group.kappa !== null && Number.isFinite(group.kappa) && group.kappa > 0 ? group.kappa : null;
    const mean = rate(group.pooled_mean);
    const path = `groups[${i}]`;
    group.biggest_regressors.forEach((entry, j) => {
      const n = count(entry.n);
      const raw = rate(entry.raw_rate), shrunk = rate(entry.shrunk_rate);
      const shift = raw !== null && shrunk !== null ? Number((shrunk - raw).toFixed(6)) : null;
      const total = n !== null && kappa !== null ? n + kappa : null;
      const rowPath = `${path}.biggest_regressors[${j}]`;
      const duplicate = group.biggest_regressors.some((other, k) => k !== j && other.name === entry.name);
      rows.push({
        // Retain the original flat indices so links to inspected rows still resolve.
        id: `${group.label}-${rows.length}`, group: group.label,
        label: duplicate ? `${entry.name} (n=${n ?? "unavailable"})` : entry.name,
        values: {
          absolute_regression: shift === null ? null : Math.abs(shift), regression: shift,
          raw_rate: raw, shrunk_rate: shrunk, n,
          raw_weight: total && n !== null ? n / total : null,
          group_weight: total && kappa !== null ? kappa / total : null,
        },
        sourcePaths: [
          ...["key", "pooled_mean", "kappa", "n_entities"].map(key => path + "." + key),
          ...["name", "n", "raw_rate", "shrunk_rate"].map(key => rowPath + "." + key),
        ],
        bindingValues: { group_key: group.key, name: entry.name, pooled_mean: mean, kappa, group_rows: count(group.n_entities) },
      });
    });
  });
  return rows;
}

export function mlbShrinkageAnalysis(): ResearchAnalysis {
  const { observation_window, groups } = snapshot<Snapshot>("mlb_shrinkage");
  return {
    id: "mlb-shrinkage-displacement", title: "Published Shrinkage Displacement",
    sport: "mlb", category: "Rate support", source: "mlb_shrinkage",
    status: "Descriptive subset", novelty: "Derived analysis", asOf: observation_window.as_of,
    description: "See how much each adjusted rate draws on its own sample and the group average. Compare catchers, umpires or batters separately.",
    scope: `Fixed ${observation_window.seasons.replace("_", "-")} sample. Each group lists the 12 largest absolute shifts. The model fits each group using all its eligible source rows. Batters needed at least 20 plate appearances against left-handed pitchers.`,
    caveat: "The model assumes rows within each group are exchangeable. Catcher and umpire rates cover out-of-zone strikes and cannot establish framing skill. Repeated names have no published IDs. These selected examples cannot establish future performance.",
    fields: [
      field("absolute_regression", "Absolute movement", "pp"), field("regression", "Shrunk minus raw", "pp"),
      field("raw_rate", "Raw rate", "percent"), field("shrunk_rate", "Shrunk rate", "percent"),
      field("n", "Source events", "number", 0), field("raw_weight", "Raw rate weight", "percent"),
      field("group_weight", "Group mean weight", "percent"),
    ],
    rows: shrinkageRows(groups),
    formula: "Raw weight = n / (n + kappa). Group weight = kappa / (n + kappa). Estimate before rounding = raw weight x raw_rate + group weight x pooled_mean. Shift = shrunk_rate - raw_rate. Absolute movement = abs(shift).",
    interpretation: "The fitted prior strength (kappa) determines how strongly the group mean pulls the raw rate. Fewer events give that mean more weight within a group. Weights use rounded kappa. The published rates are rounded separately, so a weighted average can differ slightly from the published estimate. The JSON regression field uses the opposite sign.",
    bindings: [
      { operand: "n", sourcePath: "groups[].biggest_regressors[].n", valueKey: "n", label: "Source events" },
      { operand: "raw_rate", sourcePath: "groups[].biggest_regressors[].raw_rate", valueKey: "raw_rate", label: "Raw rate" },
      { operand: "shrunk_rate", sourcePath: "groups[].biggest_regressors[].shrunk_rate", valueKey: "shrunk_rate", label: "Shrunk rate" },
      { operand: "pooled_mean", sourcePath: "groups[].pooled_mean", valueKey: "pooled_mean", label: "Group mean (fraction)" },
      { operand: "kappa", sourcePath: "groups[].kappa", valueKey: "kappa", label: "Prior strength" },
      { operand: "group_rows", sourcePath: "groups[].n_entities", valueKey: "group_rows", label: "Source rows in fit" },
    ],
    references: [
      { title: "Efron (2014), Two Modeling Strategies for Empirical Bayes Estimation", url: "https://arxiv.org/abs/1409.2677" },
      { title: "Stan case study on partial pooling in baseball", url: "https://mc-stan.org/rstanarm/articles/pooling.html" },
    ],
  };
}
