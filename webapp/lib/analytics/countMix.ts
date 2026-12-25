import type { CountContextClass, CountContextData } from "./countContext";
import type { LabDataset, LabField } from "./labTypes";
import type { ResearchRow } from "./researchTypes";

export const mixGroups = ["behind", "even", "ahead"] as const;
export const mixLabel = { behind: "Behind", even: "Even", ahead: "Ahead" };

const fields: LabField[] = [
  ...mixGroups.flatMap(id => [
    { key: id, label: mixLabel[id] + " share", unit: "percent" as const },
    { key: id + "_n", label: mixLabel[id] + " pitch count", unit: "number" as const },
    { key: id + "_base", label: mixLabel[id] + " classified", unit: "number" as const },
    { key: id + "_missing", label: mixLabel[id] + " without type", unit: "number" as const },
  ]),
  { key: "gap", label: "Ahead minus behind", unit: "pp" },
];

function comparisonRow(code: string, groups: CountContextClass[]): ResearchRow {
  const values: ResearchRow["values"] = {};
  const sourcePaths: string[] = [];
  for (const group of groups) {
    const { id, pitchTypeN, pitchMix, missingN, sourceIndex } = group;
    const matches = pitchMix.filter(item => item.pitchType === code);
    const item = matches.length === 1 ? matches[0] : undefined;
    const n = item?.n;
    const base = missingN != null && pitchTypeN && pitchTypeN > 0 ? pitchTypeN : null;
    const share = base && n != null && Number.isSafeInteger(n) && n >= 0 && n <= base ? n / base : null;
    const usable = share !== null && item && Math.abs(100 * share - item.pct) <= 0.005;
    values[id] = usable ? share : null;
    values[id + "_n"] = usable ? n! : null;
    values[id + "_base"] = base;
    values[id + "_missing"] = missingN;
    if (sourceIndex !== undefined) {
      const path = `by_leverage_class[${sourceIndex}]`;
      sourcePaths.push(path + ".n", path + ".pitch_type_n");
      if (item?.sourceIndex !== undefined) sourcePaths.push(`${path}.pitch_mix_top[${item.sourceIndex}]`);
    }
  }
  const { ahead, behind } = values;
  values.gap = ahead !== null && behind !== null ? ahead - behind : null;
  return { id: code, label: code, group: "Pre-pitch count", values, sourcePaths };
}

/** Compare disjoint count groups by pitch code, keeping unlisted types missing. */
export function countMix(data: CountContextData) {
  const groups: CountContextClass[] = [];
  for (const id of mixGroups) {
    const matches = data.classes.filter(group => group.id === id);
    if (matches.length !== 1 || matches[0].overlapping) return null;
    groups.push(matches[0]);
  }
  const codes = new Set(groups.flatMap(group => group.pitchMix.map(item => item.pitchType)));
  if (!codes.size) return null;
  const checked = groups.map(group => {
    const listed = group.pitchMix.reduce((sum, item) => sum + Math.max(0, item.n ?? 0), 0);
    return group.pitchTypeN !== null && listed > group.pitchTypeN ? { ...group, pitchMix: [] } : group;
  });
  const rows = [...codes].map(code => comparisonRow(code, checked));
  const dataset: LabDataset & { formula: string; asOf?: string } = {
    id: "mlb-count-mix", source: "mlb_count_leverage", title: "Pitch mix by count",
    sport: "mlb", category: "Count context", status: "Descriptive", fields, rows,
    description: "Shares of classified pitches by count before the pitch.",
    scope: "2025 Statcast snapshot. Each class lists up to ten pitch types. The snapshot does not give exact game dates.",
    formula: "Share = pitch count / classified pitches in that count group. Gap = ahead share minus behind share. Shares and gaps are fractions.",
    caveat: "Unlisted types stay blank. Two-strike and three-ball views overlap these groups and are excluded. Pitchers and situations vary.",
    asOf: data.asOf ?? undefined,
  };
  return { groups, dataset, rows };
}

export function orderMix(rows: ResearchRow[], metric: string) {
  function value(row: ResearchRow) {
    const share = row.values[metric];
    if (share === null) return -1;
    return metric === "gap" ? Math.abs(share) : share;
  }
  return [...rows].sort((a, b) => value(b) - value(a) || a.label.localeCompare(b.label));
}
