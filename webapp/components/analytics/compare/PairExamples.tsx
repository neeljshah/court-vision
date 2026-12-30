// One worked pair per sport, printed at build from the same published files the comparison
// tool loads, so the page has content before (and without) JavaScript.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { atlasFieldDefinition } from "@/lib/analytics/atlasFieldDefinitions";
import { marqueePair } from "@/lib/analytics/compareDefaults";
import { COMPARISON_PACKS, formatMetric, normalizeComparisonPack, type ComparisonPackKey, type RawComparables, type RawManifest, type RawPercentiles } from "@/lib/analytics/comparisonData";
import { packGuide, sampleDate, sampleLine, type GuideEntry } from "@/components/analytics/entities/packGuides";

const read = <T,>(file: string): T => JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", file), "utf-8")) as T;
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
    const file = read<RawManifest>(manifest), pack = normalizeComparisonPack(key, file, percentiles, comparables), pair = marqueePair(key, pack.entities);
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

export function PairExamples() {
  return <section className="compare-examples" aria-labelledby="compare-examples-title">
    <h2 id="compare-examples-title">Four worked comparisons</h2>
    <p>One pair per sport, read from the same files. The percentile is the share of ranked profiles with a lower value (ties count half): 90 means about nine in ten are lower. A higher percentile is not always better: for goals against, lower is better.</p>
    <div className="compare-examples-grid">{pairExamples().map(({ key, label, sides, rows, widest, floor }) => <article key={key}>
      <h3>{sides[0].name} and {sides[1].name}</h3>
      {widest && <p>Among these four, their percentiles differ most on {widest.label.toLowerCase().replace(/\bwoba\b/, "wOBA")}: percentile {widest.cells[0].percentile} against {widest.cells[1].percentile}, among the {widest.ranked} {label.replace(/^(Soccer|Tennis)/, (sport) => sport.toLowerCase())} with that number.</p>}
      <div className="compare-examples-scroll" role="region" tabIndex={0} aria-label={`${sides[0].name} and ${sides[1].name} (scrollable table)`} data-scroll-region><table>
        <thead><tr><th scope="col">Measurement</th>{sides.map((side) => <th key={side.slug} scope="col">{side.name}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.field}><th scope="row">{row.label}<small>{row.ranked} ranked</small></th>{row.cells.map((cell, index) => <td key={index}>{cell.value}{typeof cell.percentile === "number" && <small>percentile {cell.percentile}<i aria-hidden="true" style={{ width: `${cell.percentile}%` }} /></small>}</td>)}</tr>)}</tbody>
      </table></div>
      <p className="compare-examples-note">Sample: {sides.map((side) => `${side.name}, ${side.sample}`).join("; ")}. {sides[0].date}. {floor}</p>
      <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/analytics/compare/?pack=${key}&a=${sides[0].slug}&b=${sides[1].slug}`}>Open this pair in the tool</a>
    </article>)}</div>
  </section>;
}
