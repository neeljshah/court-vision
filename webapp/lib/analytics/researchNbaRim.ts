import { field, type SourceRow } from "./labHelpers";
import { buildRimProfileLabDataset } from "./labRimProfile";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

export type RimSource = {
  seasons: { season: string; n_qualified?: number; min_on_floor?: number; leaders: SourceRow[] }[];
};

export type RimSeason = {
  season: string;
  selected: number;
  qualified: number | null;
  both: number;
  mixed: number;
  mixedPositive: number;
  unchanged: number;
  higherShare: number;
  missing: number;
};

const positiveCount = (n: unknown) => typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : null;
const proportion = (n: number | null) => n !== null && n >= 0 && n <= 1 ? n : null;
const reduction = (delta: number | null) => delta === null || Math.abs(delta) > 1 ? null : -delta;

function recordDirection(s: RimSeason, share: number | null, efg: number | null, index: number | null) {
  if (share === null || efg === null) {
    s.missing++;
    return "One or both published differences are unavailable.";
  }
  if (share === 0 || efg === 0) {
    s.unchanged++;
    return "At least one difference is zero at published precision.";
  }
  if (share < 0) {
    s.higherShare++;
    return "Higher opponent rim share on court.";
  }
  if (efg > 0) {
    s.both++;
    return "Both lower. Opponent rim share and rim eFG% were lower on court.";
  }
  s.mixed++;
  if (index !== null && index > 0) s.mixedPositive++;
  return "Lower share, higher eFG%. Opponents took a smaller share of shots at the rim but shot more efficiently there on court.";
}

/** Keep the Lab's season, source order and on/off observations. Research expresses reductions as off minus on. */
export function buildNbaRimResearch(source: RimSource): ResearchAnalysis {
  const lab = buildRimProfileLabDataset(source);
  const profiles = new Map(lab.rows.map(row => [row.id, row]));
  const rows: ResearchRow[] = [];
  const rimSeasons: RimSeason[] = [];
  source.seasons.forEach((block, seasonIndex) => {
    const base = `seasons[${seasonIndex}]`;
    const summary: RimSeason = {
      season: block.season, selected: block.leaders.length, qualified: positiveCount(block.n_qualified),
      both: 0, mixed: 0, mixedPositive: 0, unchanged: 0, higherShare: 0, missing: 0,
    };
    block.leaders.forEach((leader, i) => {
      const path = `${base}.leaders[${i}]`;
      const profile = profiles.get(`${block.season}-${i}`);
      if (!profile || profile.label !== leader.player_name) throw new Error(`Unmatched rim profile at ${path}`);
      const { id, label, group, definition, values } = profile;
      const share = reduction(values.delta);
      const efg = reduction(values.rim_efg_delta);
      // The published deltas have four decimals. Their mean can need a fifth.
      const index = share === null || efg === null ? null : Number(((share + efg) / 2).toFixed(5));
      const direction = recordDirection(summary, share, efg, index);
      rows.push({
        id, label, group, definition,
        values: {
          two_axis_pressure: index, frequency_reduction: share, efg_reduction: efg,
          share_on: proportion(values.rim_share_allowed_on), share_off: proportion(values.rim_share_allowed_off),
          minutes: values.min_on !== null && values.min_on >= 0 ? values.min_on : null,
          source_rank: positiveCount(leader.rank),
        },
        note: `${direction} Source rank uses the season's on-minus-off rim share. The two research differences reverse the source signs.`,
        sourcePaths: [
          ...["player_name", "rank", "delta", "rim_efg_delta", "rim_share_allowed_on", "rim_share_allowed_off", "min_on"]
            .map(key => `${path}.${key}`),
          `${base}.n_qualified`, `${base}.min_on_floor`, `${base}.season`,
        ],
      });
    });
    rimSeasons.push(summary);
  });
  return {
    id: "nba-rim-two-axis-pressure", title: "Opponent rim attempts and finishing",
    sport: "nba", category: "Defensive profiles", source: lab.source, status: "Experimental descriptive", novelty: "Derived analysis",
    description: "When opponents took a smaller share of their shots at the rim with a player on court, did they also shoot less efficiently there?",
    scope: lab.scope, rows, rimSeasons,
    populationDefinition: {
      status: "unpublished", tableGroupLabel: "Season",
      reason: "The source ranks players by the change in opponent rim share alone. Each season shows only the lowest on-minus-off differences. Players can appear in both seasons.",
    },
    fields: [
      field("two_axis_pressure", "Equal-weight rim index", "pp", 3),
      field("frequency_reduction", "Rim share (off - on)", "pp"),
      field("efg_reduction", "Rim eFG% (off - on)", "pp"),
      field("share_on", "Rim share on court", "percent"), field("share_off", "Rim share off court", "percent"),
      field("minutes", "On-court minutes"), field("source_rank", "Source share rank", "number", 0),
    ],
    formula: "The source reports on minus off. The table reverses each published difference so a positive value means lower on court. The equal-weight index averages both differences in percentage points. The source rounds the shares and differences separately.",
    interpretation: "Rim share is the fraction of opponent field goal attempts at the rim. Rim eFG% measures effective field goal percentage on those attempts. Read both changes because either component can offset the other.",
    caveat: "Equal weighting is a presentation choice. Teammates, schemes, opponents and shot quality can differ. These selected associations cannot isolate a player's impact. Exact dates, opponent attempt counts, off-court minutes and separate on/off rim eFG% levels are unavailable.",
    references: [
      { title: "NBA glossary of shooting statistics", url: "https://www.nba.com/stats/help/glossary" },
      { title: "NBA opponent shooting", url: "https://www.nba.com/stats/teams/opponent-shooting" },
    ],
  };
}
