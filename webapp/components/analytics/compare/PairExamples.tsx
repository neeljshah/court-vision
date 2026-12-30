// One worked pair per sport, printed at build from the same published files the comparison
// tool loads, so the page has content before (and without) JavaScript.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { atlasFieldDefinition } from "@/lib/analytics/atlasFieldDefinitions";
import { marqueePair } from "@/lib/analytics/compareDefaults";
import { COMPARISON_PACKS, formatMetric, normalizeComparisonPack, type ComparisonPackKey, type RawComparables, type RawManifest, type RawPercentiles } from "@/lib/analytics/comparisonData";
import { RowPlot, type Mark } from "@/components/analytics/novel/RowPlot";
import { packGuide, sampleDate, sampleLine, type GuideEntry } from "@/components/analytics/entities/packGuides";

const read = <T,>(file: string): T => JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", file), "utf-8")) as T;
// The tool's default batters (Judge, Ohtani) sit at almost the same percentiles, so the worked example uses a pair that differs.
const PAIRS: Partial<Record<ComparisonPackKey, [string, string]>> = { mlb_batters: ["aaron_judge", "luis_arraez"] };
const FIELDS: Partial<Record<ComparisonPackKey, string[]>> = {
  nba_players: ["career_pts_per36", "career_reb_per36", "career_ast_per36", "career_fg_pct"],
  mlb_batters: ["avg_exit_velo", "exit_velo_p90", "avg_estimated_woba_on_contact", "pct_pitches_in_rulebook_zone"],
  soccer: ["gd_l10", "gf_l10", "ga_l10", "clean_sheet_rate_l10"],
  tennis: ["hard_wr_career", "clay_wr_career", "grass_wr_career", "clay_minus_hard_career"],
};

export function pairExamples() {
  const percentiles = read<RawPercentiles>("entity_percentiles.json"), comparables = read<RawComparables>("entity_comparables.json");
  return COMPARISON_PACKS.flatMap(({ key, label, manifest }) => {
    const fields = FIELDS[key];
    if (!fields) return [];
    const file = read<RawManifest>(manifest), pack = normalizeComparisonPack(key, file, percentiles, comparables), pair = PAIRS[key] || marqueePair(key, pack.entities);
    if (!pair) return [];
    const sides = pair.map((slug) => pack.entities.find((entity) => entity.slug === slug)!);
    const asEntry = (side: typeof sides[number]): GuideEntry => ({ entity: side.sourceEntity || side.name, key_numbers: side.values, as_of: side.asOf, floors: side.floors });
    const rows = fields.map((field) => ({
      field, label: atlasFieldDefinition(key, field).label,
      ranked: percentiles.packs?.[key]?.fields?.[field]?.n_ranked, // a field can cover fewer profiles than the group
      cells: sides.map((side) => ({ value: formatMetric(side.values[field], field), percentile: side.percentiles[field] })),
    }));
    const widest = rows.filter(({ cells }) => cells.every(({ percentile }) => typeof percentile === "number"))
      .sort((x, y) => Math.abs(y.cells[0].percentile - y.cells[1].percentile) - Math.abs(x.cells[0].percentile - x.cells[1].percentile))[0];
    return [{ key, label, sides: sides.map((side) => ({ slug: side.slug, name: side.name, sample: sampleLine(key, asEntry(side)), date: sampleDate(key, asEntry(side)) })),
      rows, widest, floor: packGuide(key, (file.entries || []) as GuideEntry[])?.floor || "" }];
  });
}

const MARKS: Mark[] = ["fill", "ring"];
const inText = (label: string) => label.toLowerCase().replace(/\bwoba\b/, "wOBA");
type Example = ReturnType<typeof pairExamples>[number];
const gap = ({ cells }: Example["rows"][number]) => Math.abs(cells[0].percentile - cells[1].percentile);
/** Names every measurement that shares the widest gap: two of them can tie. */
function pairTitle(rows: Example["rows"], widest: Example["widest"]) {
  const tied = rows.filter((row) => gap(row) === gap(widest));
  return `Of these four, they differ most on ${tied.map((row) => inText(row.label)).join(" and on ")}: ${tied.length > 1
    ? `${gap(widest)} percentile points each` : `percentile ${widest.cells[0].percentile} against ${widest.cells[1].percentile}`}`;
}
const groupName = (label: string) => label.replace(/^(Soccer|Tennis)/, (sport) => sport.toLowerCase());
const PERCENTILES = [0, 25, 50, 75, 100];

export function PairExamples() {
  return <section className="compare-examples" aria-labelledby="compare-examples-title">
    <h2 id="compare-examples-title">Four worked comparisons</h2>
    <p>One pair per sport, read from the same files. The percentile is the share of ranked profiles with a lower value (ties count half): 90 means about nine in ten are lower. A higher percentile is not always better: for goals against, lower is better.</p>
    <div className="compare-examples-grid">{pairExamples().map(({ key, label, sides, rows, widest, floor }) => <article key={key}>
      <h3>{sides[0].name} and {sides[1].name}</h3>
      {widest && <RowPlot id={`pair-${key}`} title={pairTitle(rows, widest)}
        axis="Percentile among the ranked profiles (0 lowest, 100 highest)" ticks={PERCENTILES} tickText={String} source="entity_percentiles.json"
        legend={sides.map((side, index) => ({ mark: MARKS[index], text: side.name }))}
        rows={rows.map((row) => ({
          id: row.field, label: row.label, sub: `${row.ranked} ranked`,
          points: row.cells.flatMap(({ percentile }, index) => typeof percentile === "number" ? [{ value: percentile, mark: MARKS[index] }] : []),
          text: row.cells.map((cell, index) => <span key={sides[index].slug} style={{ display: "block" }}>{sides[index].name} <strong>{cell.value}</strong>{typeof cell.percentile === "number" ? `, percentile ${cell.percentile}` : ", not ranked"}</span>),
        }))}
        caption={`Two profiles on four measurements. The widest gap is measured among the ${widest.ranked} ${groupName(label)} with that number. A higher percentile is not always better; the rank is only among the profiles in this file, and it hides how large the difference is in the measurement itself.`} />}
      <details className="compare-examples-table"><summary>The same numbers as a table</summary><div className="compare-examples-scroll" role="region" tabIndex={0} aria-label={`${sides[0].name} and ${sides[1].name} (scrollable table)`} data-scroll-region><table>
        <thead><tr><th scope="col">Measurement</th>{sides.map((side) => <th key={side.slug} scope="col">{side.name}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.field}><th scope="row">{row.label}<small>{row.ranked} ranked</small></th>{row.cells.map((cell, index) => <td key={index}>{cell.value}{typeof cell.percentile === "number" && <small>percentile {cell.percentile}</small>}</td>)}</tr>)}</tbody>
      </table></div></details>
      <p className="compare-examples-note">Sample: {sides.map((side) => `${side.name}, ${side.sample}`).join("; ")}. {sides[0].date}. {floor}</p>
      <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/analytics/compare/?pack=${key}&a=${sides[0].slug}&b=${sides[1].slug}`}>Open this pair in the tool</a>
    </article>)}</div>
  </section>;
}
