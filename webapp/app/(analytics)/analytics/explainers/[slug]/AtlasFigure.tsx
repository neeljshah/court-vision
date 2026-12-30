// AtlasFigure.tsx -- the picture for the guide on atlas analyses: every pitch type in the manifest the
// guide quotes, its middle speed and the range that holds the middle 80% of its pitches.
import { loadArtifact } from "@/lib/showcase.server";
import { pitchSearchNames } from "@/lib/analytics/pitchTypeSearch";
import { RowPlot } from "@/components/analytics/novel/RowPlot";
import { freeTicks } from "@/components/analytics/findings/BeforeAfterRows";

type Entry = { entity: string; as_of: string; key_numbers: { n_pitches: number; pct_of_all_pitches: number; velo_p10: number; velo_p50: number; velo_p90: number } };
const PREFIX = "pitch_type:";
const mph = (v: number) => v.toFixed(1);

export function AtlasFigure() {
  const manifest = loadArtifact("atlas_mlb_pitch_manifest") as unknown as { entries?: Entry[] } | null;
  const types = (manifest?.entries ?? [])
    .filter((entry) => entry.entity.startsWith(PREFIX))
    .map((entry) => ({ ...entry.key_numbers, asOf: entry.as_of, code: entry.entity.slice(PREFIX.length) }))
    .sort((a, b) => b.velo_p50 - a.velo_p50);
  if (!types.length) return null;
  const name = (code: string) => (pitchSearchNames[code] ? `${pitchSearchNames[code]} (${code})` : code);
  const first = types[0], last = types[types.length - 1];
  const fewest = Math.min(...types.map((t) => t.n_pitches));
  return (
    <div data-testid="atlas-figure" style={{ maxWidth: 860, marginTop: 32 }}>
      <h2 className="overline">The pitch atlas as a picture</h2>
      <RowPlot
        id="atlas-speeds"
        title={`Sorted by middle speed, the ${types.length} pitch codes run from ${name(first.code)} at ${mph(first.velo_p50)} mph to ${name(last.code)} at ${mph(last.velo_p50)} mph`}
        axis="Release speed (miles per hour)"
        ticks={freeTicks(types.flatMap((t) => [t.velo_p10, t.velo_p90]))}
        tickText={String}
        source="atlas_mlb_pitch_manifest.json"
        legend={[{ mark: "fill", text: "middle speed" }, { mark: "range", text: "10th to 90th percentile" }]}
        open={10}
        rows={types.map((t) => ({
          id: t.code, label: name(t.code), sub: `${t.n_pitches.toLocaleString("en-US")} pitches, ${t.pct_of_all_pitches || "under 0.01"}% of all`,
          points: [{ value: t.velo_p50, lo: t.velo_p10, hi: t.velo_p90 }],
          text: <><strong>{mph(t.velo_p50)} mph</strong>, {mph(t.velo_p10)} to {mph(t.velo_p90)}</>,
        }))}
        caption={`The field is velo_p50, one choice among several: sorting by share of pitches gives another order. Pitches of the season pull dated ${first.asOf}, all pitchers together. Two codes, UN and UNK, stand for an unknown or missing type. The rarest code has only ${fewest} pitches, so its row is unsteady, and the range is the spread of pitches, not a confidence interval. The axis does not start at zero.`}
      />
    </div>
  );
}
