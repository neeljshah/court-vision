// MatchTypeChart.tsx -- home against neutral ground by type of match, for the soccer home-advantage finding.
import { RowChart } from "@/components/charts/RowChart";

interface MatchTypeRow { bucket: string; true_home_n: number; true_home_goal_diff: number; neutral_n: number; neutral_goal_diff: number; effect_goal_diff: number }

const BUCKET: Record<string, string> = { Friendlies: "Friendlies", Qualifiers: "Qualifiers", "Finals & continental": "Finals and continental" };
const goals = (v: number) => v.toFixed(2);

export function MatchTypeChart({ rows }: { rows: MatchTypeRow[] }) {
  if (!rows.length) return null;
  const widest = rows.reduce((a, b) => (b.effect_goal_diff > a.effect_goal_diff ? b : a));
  const name = (row: MatchTypeRow) => BUCKET[row.bucket] ?? row.bucket;
  return (
    <RowChart
      id="match-types"
      title={`Home and neutral goal differences are furthest apart in ${name(widest).toLowerCase()}: ${goals(widest.effect_goal_diff)} goals`}
      axisLabel="Average goals for the first-named team minus goals against it"
      rows={rows.map((row) => ({
        key: row.bucket, label: name(row), sub: `${row.true_home_n.toLocaleString()} home, ${row.neutral_n.toLocaleString()} neutral`,
        points: [{ name: "At home", value: row.true_home_goal_diff }, { name: "Neutral venue", value: row.neutral_goal_diff, tone: "third" }],
      }))}
      format={goals}
      signed
      caption="Neutral matches are not a random sample, and nothing adjusts for team strength. The file has no interval."
    />
  );
}
