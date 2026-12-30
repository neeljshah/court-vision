// RepeatPictures.tsx -- is a repeat more than a favourite pitch? First against the overall mix, then by
// count, then against each pitcher's own mix (a second published file that carries intervals).
import { count, pct } from "@/components/charts/answerMath";
import { countClassLabel, pitchName } from "@/components/analytics/pitchLabels";
import { pitchCell, type PitchSequencingData } from "@/lib/analytics/pitchSequencing";
import { PlotSection, points, RowPlot, signedPoints, wholePct } from "../novel/RowPlot";

const SOURCE = "public/data/showcase/pitch_sequencing.json";
const EXCESS = "public/data/showcase/novel_pitch_repeat_excess.json";

interface ExcessCell { cell: string; n_pairs: number; repeat_rate: number; expected_repeat_rate: number; excess: number; ci95: [number, number]; excludes_zero: boolean; masked: boolean }
export interface RepeatExcess { as_of?: string; panels: Record<"overall" | "by_count_class" | "by_count" | "by_previous_family", { n_pairs: number; cells: ExcessCell[] }> }
export interface RepeatRow { type: string; repeat: number; overall: number; from: number; other: { to: string; share: number; n: number } }

/** For each type: how often it followed itself, how often it came next after any listed type, and the most common different pitch. */
export function repeatRows(data: PitchSequencingData): RepeatRow[] {
  const all = data.classes.find((item) => item.id === "all");
  if (!all) return [];
  const total = data.pitchTypes.reduce((sum, _, row) => sum + (all.rowNFrom[row] ?? 0), 0);
  return data.pitchTypes.flatMap((type, index) => {
    const cells = data.pitchTypes.map((_, column) => pitchCell(data, all, index, column));
    const self = cells[index];
    const column = data.pitchTypes.map((_, row) => all.countMatrix[row]?.[index] ?? null);
    if (!total || !self || self.masked || self.probability === null || self.denominator === null || column.includes(null)) return [];
    const other = cells.filter((cell, at) => at !== index && cell?.probability != null).sort((a, b) => b!.probability! - a!.probability!)[0];
    return other ? [{ type, repeat: self.probability, overall: column.reduce<number>((sum, n) => sum + n!, 0) / total, from: self.denominator, other: { to: other.to, share: other.probability!, n: other.count ?? 0 } }] : [];
  });
}

const FAMILY: Record<string, string> = { fastball: "fastballs", breaking: "breaking pitches", offspeed: "offspeed pitches" };

const excessRows = (cells: ExcessCell[], prefix = "") => cells.filter((cell) => !cell.masked).map((cell) => ({
  id: cell.cell, label: `${prefix}${cell.cell.charAt(0).toUpperCase()}${cell.cell.slice(1)}`, sub: `${count(cell.n_pairs)} pairs`, points: [{ value: cell.excess, lo: cell.ci95[0], hi: cell.ci95[1] }],
  text: <><strong>{points(cell.excess)}</strong> ({points(cell.ci95[0])} to {points(cell.ci95[1])})</>,
}));

export function RepeatPictures({ data, excess }: { data: PitchSequencingData; excess: RepeatExcess }) {
  const rows = repeatRows(data);
  const ahead = data.classes.find((item) => item.id === "ahead"), behind = data.classes.find((item) => item.id === "behind");
  const byCount = !ahead || !behind ? [] : data.pitchTypes.flatMap((type, index) => {
    const a = pitchCell(data, ahead, index, index), b = pitchCell(data, behind, index, index);
    return a?.probability != null && b?.probability != null && !a.masked && !b.masked ? [{ type, ahead: a, behind: b }] : [];
  });
  const overall = excess.panels.overall.cells[0];
  const counts = excess.panels.by_count.cells.filter((cell) => !cell.masked);
  const top = counts.reduce((a, b) => b.excess > a.excess ? b : a);
  const families = excess.panels.by_previous_family.cells.filter((cell) => !cell.masked).sort((a, b) => b.excess - a.excess);
  const most = families[0], least = families[families.length - 1];
  if (!rows.length) return null;
  return <>
    <PlotSection id="repeats" title="Which pitches follow themselves?">
      <RowPlot id="ps-repeat" title={`${rows.filter((row) => row.repeat > row.overall).length} of ${rows.length} pitch types came more often after themselves than after pitches in general`}
        axis="Share of next pitches" ticks={[0, 0.1, 0.2, 0.3, 0.4, 0.5]} tickText={wholePct} source={SOURCE}
        legend={[{ mark: "fill", text: "After the same type" }, { mark: "ring", text: "After any listed type" }]}
        rows={rows.map((row) => ({ id: row.type, label: pitchName(row.type), sub: `${count(row.from)} pairs start with it`, points: [{ value: row.overall, mark: "ring" as const }, { value: row.repeat }], text: <><strong>{pct(row.repeat)}</strong> after itself, {pct(row.overall)} in general</> }))}
        caption={`2025 MLB season, pairs that start with one of the ${data.pitchTypes.length} listed types. Much of the gap has a plain cause: a pitcher who throws many sweepers follows a sweeper with another more often. The third chart allows for that.`} />
      {byCount.length ? <RowPlot id="ps-repeat-count" title={`${byCount.filter((row) => row.behind.probability! > row.ahead.probability!).length} of ${byCount.length} types were repeated more often with the pitcher behind than ahead`}
        axis="Share of next pitches that were the same type" ticks={[0, 0.2, 0.4, 0.6]} tickText={wholePct} source={SOURCE}
        legend={[{ mark: "fill", text: countClassLabel("behind") }, { mark: "ring", text: countClassLabel("ahead") }]}
        rows={byCount.map((row) => ({ id: row.type, label: pitchName(row.type), sub: `${count(row.behind.denominator)} and ${count(row.ahead.denominator)} pairs`, points: [{ value: row.ahead.probability!, mark: "ring" as const }, { value: row.behind.probability! }], text: <>behind {pct(row.behind.probability!)}, ahead {pct(row.ahead.probability!)}</> }))}
        caption="The count is the one before the second pitch. Pairs are given for behind first, then ahead. Different pitchers fall behind and get ahead, so this is not one pitcher changing his mind." /> : null}
    </PlotSection>
    <PlotSection id="own-mix" title="Is it more than a favourite pitch?" lead={`A second file compares each pitcher with himself. It asks how often his own mix of pitches at that count would give a repeat by chance. The answer is ${pct(overall.expected_repeat_rate)}. The recorded share is ${pct(overall.repeat_rate)}.`}>
      <RowPlot id="ps-excess" title={`Repeats were ${(overall.excess * 100).toFixed(1)} points above each pitcher's own mix, and most above it at ${top.cell}`}
        axis="Recorded repeats minus expected repeats, percentage points" ticks={[-0.05, 0, 0.05, 0.1]} tickText={signedPoints} zero={0} source={EXCESS}
        legend={[{ mark: "fill", text: "Difference" }, { mark: "range", text: "95% interval from the file" }]}
        rows={[...excessRows(excess.panels.overall.cells), ...excessRows(counts, "Count ")]}
        caption={`${count(overall.n_pairs)} pairs. ${counts.filter((cell) => cell.excess > 0 && cell.excludes_zero).length} of ${counts.length} counts are clearly above zero, and ${counts.filter((cell) => cell.excess < 0 && cell.excludes_zero).length} clearly below. There is no 0-0 row because that count has no earlier pitch. The batter, the score and the last result are not allowed for, so this does not show a plan.`} />
      <RowPlot id="ps-excess-family" title={`Repeats were furthest above the pitcher's own mix for ${FAMILY[most.cell] ?? most.cell} (${points(most.excess)}) and least for ${FAMILY[least.cell] ?? least.cell} (${points(least.excess)})`}
        axis="Recorded repeats minus expected repeats, percentage points" ticks={[0, 0.02, 0.04, 0.06]} tickText={signedPoints} zero={0} source={EXCESS}
        rows={excessRows(excess.panels.by_previous_family.cells)} caption={`The same ${count(excess.panels.by_previous_family.n_pairs)} pairs, grouped by the kind of pitch thrown first. Fastballs are repeated most often, but that is mostly because pitchers throw so many of them. The lines are 95% intervals from the file.`} />
    </PlotSection>
    <PlotSection id="changes" title="When the pitch changes, what comes next?">
      <table className="pa-table"><caption className="sr-only">Most common different next pitch</caption><thead><tr><th scope="col">After</th><th scope="col">Most common different pitch</th><th scope="col">Share</th><th scope="col">Pairs</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.type}><th scope="row">{pitchName(row.type)}</th><td data-label="Most common different pitch">{pitchName(row.other.to)}</td><td data-label="Share">{pct(row.other.share)}</td><td data-label="Pairs">{count(row.other.n)} of {count(row.from)}</td></tr>)}</tbody></table>
      <p className="pa-reading">Shares are of all next pitches after that type, at any count in the 2025 MLB season. They describe what was thrown and do not forecast a pitch.</p>
    </PlotSection>
  </>;
}
