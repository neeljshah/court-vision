// The list behind /analytics/research/: every research analysis, grouped by sport, with its row count,
// its date and the state of that source. Server component; reads getResearchAnalyses().
import Link from "next/link";
import { RowPlot, wholePct } from "@/components/analytics/novel/RowPlot";
import { axisTicks } from "@/components/charts/RowChart";
import { noticesForModules } from "@/lib/analytics/dataIntegrity";
import type { ResearchAnalysis } from "@/lib/analytics/researchTypes";

/** Name of a sport on its own, and at the end of "are about ...". */
const SPORT: Record<string, [name: string, inText: string]> = {
  nba: ["NBA", "the NBA"], mlb: ["MLB", "MLB"], soccer: ["Soccer", "soccer"], tennis: ["Tennis", "tennis"], all: ["More than one sport", "more than one sport"],
};
const n = (value: number) => value.toLocaleString("en-US");
const plural = (value: number, one: string, many: string) => `${n(value)} ${value === 1 ? one : many}`;
const firstSentence = (text: string) => text.split(/(?<=\.)\s+(?=[A-Z])/)[0];

/** The day the analysis states, or null when it states none; its source file can still carry a date. */
export function analysisDay(analysis: Pick<ResearchAnalysis, "asOf" | "sources">): string | null {
  return /^\d{4}-\d{2}-\d{2}/.exec(analysis.asOf || analysis.sources?.[0]?.asOf || "")?.[0] ?? null;
}

/** From the integrity notices of every source file of the analysis. */
export function sourceState(analysis: Pick<ResearchAnalysis, "source" | "sources">): "source under review" | "source rebuilt" | null {
  const notices = noticesForModules([analysis.source, ...(analysis.sources || []).map(source => source.id)]);
  if (notices.some(notice => notice.status === "under-review")) return "source under review";
  return notices.length ? "source rebuilt" : null;
}

export function researchGroups(all: ResearchAnalysis[]) {
  return [...new Set(all.map(analysis => analysis.sport))].map(sport => ({
    sport, name: SPORT[sport]?.[0] ?? sport, inText: SPORT[sport]?.[1] ?? sport,
    analyses: all.filter(analysis => analysis.sport === sport).sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title)),
  })).sort((a, b) => Number(a.sport === "all") - Number(b.sport === "all") || b.analyses.length - a.analyses.length);
}

export function ResearchIndex({ analyses }: { analyses: ResearchAnalysis[] }) {
  if (!analyses.length) return null;
  const groups = researchGroups(analyses), total = analyses.length;
  const most = groups.reduce((best, group) => group.analyses.length > best.analyses.length ? group : best);
  const undated = analyses.filter(analysis => !analysisDay(analysis)).length;
  const inState = (state: string) => analyses.filter(analysis => sourceState(analysis) === state).length;
  const review = inState("source under review"), rebuilt = inState("source rebuilt");
  return <>
    <nav aria-label="On this page" className="an-toc">
      <a href="#count">How many</a>
      {groups.map(group => <a key={group.sport} href={`#sport-${group.sport}`}>{group.name}</a>)}
    </nav>
    <section id="count" className="an-section" aria-label="Analyses by sport">
      <RowPlot id="research-count" title={`${n(most.analyses.length)} of the ${n(total)} analyses are about ${most.inText}`}
        axis="Number of analyses" ticks={axisTicks(0, most.analyses.length)} tickText={n} zero={0} bars source=""
        rows={groups.map(group => ({ id: group.sport, label: group.name, points: [{ value: group.analyses.length }], text: `${plural(group.analyses.length, "analysis", "analyses")}, ${wholePct(group.analyses.length / total)}` }))}
        caption={`All ${n(total)} published analyses. A sport with more of them has more published files, not better results. ${plural(undated, "analysis states", "analyses state")} no date. ${review ? `${n(review)} ${review === 1 ? "has" : "have"} a source under review. ` : ""}${rebuilt ? `${n(rebuilt)} ${rebuilt === 1 ? "uses" : "use"} a file that was rebuilt after an error was found. ` : ""}Row counts are not game counts: a row can be a player, a team, a pair of teams or a phase of the game.`} />
    </section>
    {groups.map(group => (
      <section key={group.sport} id={`sport-${group.sport}`} aria-labelledby={`sport-${group.sport}-h`} className="an-section">
        <h2 id={`sport-${group.sport}-h`}>{group.name}: {plural(group.analyses.length, "analysis", "analyses")}</h2>
        <ul className="an-cards">
          {group.analyses.map(analysis => {
            const day = analysisDay(analysis), state = sourceState(analysis);
            return <li key={analysis.id} className="an-card">
              <Link href={`/analytics/research/${analysis.id}/`} prefetch={false}>{analysis.title}</Link>
              <p>{firstSentence(analysis.description)}</p>
              <p className="an-meta">{analysis.category}. {plural(analysis.rows.length, "row", "rows")}, {day ? `dated ${day}` : "no date stated"}{state ? `, ${state}` : ""}</p>
            </li>;
          })}
        </ul>
      </section>
    ))}
  </>;
}
