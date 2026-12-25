"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { matchesResearchPopulation, researchComparisonPolicy } from "@/lib/analytics/researchComparisonPolicy";
import type { ResearchAnalysis } from "@/lib/analytics/researchTypes";
import { LAB_TABLE_PAGE_SIZE } from "@/components/analytics/lab/LabTable";
import { researchRowMatcher } from "@/lib/analytics/searchText";

type View = { metric: string; second: string; group: string; population: string; query: string; ascending: boolean; view: string; row: string; page: number; sign?: string };
function defaultChartView(comparison: ReturnType<typeof researchComparisonPolicy>, population: string): string {
  return comparison.compatible || comparison.populations.some(item => item.key === population && item.compatibility === "compatible") ? "rank" : "table";
}
const defaults = (a: ResearchAnalysis): View => {
  const comparison = researchComparisonPolicy(a.rows, a);
  const population = comparison.compatible ? "all" : comparison.populations.find(item => item.compatibility === "compatible")?.key || "all";
  return { metric: a.fields[0].key, second: a.fields[1]?.key || a.fields[0].key, group: "all", population, query: "", ascending: false, view: defaultChartView(comparison, population), row: "", page: 1 };
};
const parameters = { metric: "metric", second: "y", group: "group", population: "population", query: "q", ascending: "order", view: "view", row: "row", page: "page", sign: "sign" } as const;

function legacyComebackGroup(group: string): string | null {
  if (group === "lead_00") return "Tied score";
  const positive = /^Deficit (\d+)-(\d+)$/.exec(group);
  if (positive) return `Home leads ${Number(positive[1])}-${Number(positive[2])}`;
  const negative = /^lead_-(\d+)_(\d+)$/.exec(group);
  return negative ? `Home trails ${Number(negative[1])}-${Number(negative[2])}` : null;
}

export function visibleRows(a: ResearchAnalysis, view: View, comparison: ReturnType<typeof researchComparisonPolicy>) {
  if (comparison.compatible || a.populationDefinition?.tableGroupLabel) {
    return a.rows.filter(row => (view.group === "all" || row.group === view.group)
      && (!view.sign || row.lineup?.sign === view.sign));
  }
  if (view.population === "all") return a.rows;
  const population = comparison.populations.find(item => item.key === view.population);
  return population ? a.rows.filter(row => matchesResearchPopulation(row, population)) : [];
}

function validateRow(a: ResearchAnalysis, next: View): View {
  const comparison = researchComparisonPolicy(a.rows, a), initial = defaults(a);
  if (!comparison.compatible && next.population !== "all" && !comparison.populations.some(item => item.key === next.population)) next.population = initial.population;
  const matches = researchRowMatcher(next.query, a.id);
  const aggregateIds = new Set(comparison.aggregateRows.map(row => row.id));
  const published = visibleRows(a, next, comparison);
  const selected = published.find(r => r.id === next.row && (aggregateIds.has(r.id) || matches(r)));
  const total = published.filter(r => !aggregateIds.has(r.id) && matches(r)).length;
  const requestedPage = Number.isSafeInteger(next.page) && next.page > 0 ? next.page : 1;
  return { ...next, row: selected?.id || "", page: Math.min(requestedPage, Math.max(1, Math.ceil(total / LAB_TABLE_PAGE_SIZE))) };
}

function readView(a: ResearchAnalysis): View {
  const p = new URLSearchParams(window.location.search), next = defaults(a);
  if (a.fields.some(f => f.key === p.get("metric"))) next.metric = p.get("metric")!;
  if (a.fields.some(f => f.key === p.get("y"))) next.second = p.get("y")!;
  const requestedGroup = p.get("group");
  if (requestedGroup && a.rows.some(r => r.group === requestedGroup)) next.group = requestedGroup;
  else if (requestedGroup && a.id === "comeback-rates-deficit-time") {
    const mappedGroup = legacyComebackGroup(requestedGroup);
    if (mappedGroup && a.rows.some(r => r.group === mappedGroup)) next.group = mappedGroup;
  }
  if (p.get("population")) next.population = p.get("population")!;
  const sign = p.get("sign");
  if (sign && a.rows.some(row => row.lineup?.sign === sign)) next.sign = sign;
  next.query = p.get("q") || "";
  next.ascending = p.get("order") === "asc";
  const requestedView = p.get("view");
  const hasRequestedView = requestedView !== null && ["rank", "scatter", "table", "distribution"].includes(requestedView);
  if (hasRequestedView) next.view = requestedView;
  next.row = p.get("row") || "";
  const requestedPage = p.get("page") || "";
  if (/^[1-9]\d*$/.test(requestedPage)) next.page = Number(requestedPage);
  if (a.id === "mlb-shrinkage-displacement") {
    // Older links selected a rate group by its full label, or searched all three groups.
    if (!p.has("population")) {
      const row = a.rows.find(r => r.id === next.row) ?? a.rows.find(r => r.group === next.group);
      const populations = researchComparisonPolicy(a.rows, a).populations;
      if (row) next.population = populations.find(item => matchesResearchPopulation(row, item))?.key ?? "all";
      else if (next.query || next.page > 1) next.population = "all";
    }
    next.group = "all";
    if (next.population === "all") next.view = "table";
  }
  const restored = validateRow(a, next);
  if (a.populationDefinition?.tableGroupLabel) {
    // Saved chart links can still open their statistic, search and inspected row in the table.
    restored.view = "table";
    restored.population = "all";
    restored.ascending = false;
  } else if (!hasRequestedView) {
    restored.view = defaultChartView(researchComparisonPolicy(a.rows, a), restored.population);
  }
  return restored;
}

type Snapshot = { analysis: ResearchAnalysis; view: View };

export function useResearchView(a: ResearchAnalysis) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const latest = useRef<Snapshot | null>(null);
  const publish = useCallback((view: View) => {
    const next = { analysis: a, view: validateRow(a, view) };
    latest.current = next;
    setSnapshot(next);
  }, [a]);
  useEffect(() => {
    const restore = () => publish(readView(a));
    // Accepted input may precede this passive effect, including StrictMode replay.
    if (latest.current?.analysis !== a) restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [a, publish]);
  useEffect(() => {
    // A newer input or navigation invalidates effects from an older render.
    if (!snapshot || snapshot.analysis !== a || latest.current !== snapshot) return;
    const state = snapshot.view;
    const url = new URL(window.location.href), initial = defaults(a);
    initial.view = defaultChartView(researchComparisonPolicy(a.rows, a), state.population);
    // Distinguish a search in the default group from an older cross-group search.
    if (a.id === "mlb-shrinkage-displacement" && state.query) initial.population = "";
    for (const key of Object.keys(parameters) as (keyof View)[]) {
      if (key === "sign" && !a.rows[0]?.lineup) continue;
      if (state[key] === initial[key]) url.searchParams.delete(parameters[key]);
      else url.searchParams.set(parameters[key], key === "ascending" ? "asc" : String(state[key]));
    }
    window.history.replaceState(window.history.state, "", url);
  }, [a, snapshot]);
  return {
    state: snapshot?.analysis === a ? snapshot.view : defaults(a),
    change: (patch: Partial<View>) => {
      const current = latest.current?.analysis === a ? latest.current.view : readView(a);
      const next = { ...current, ...patch };
      if ((["metric", "second", "group", "population", "query", "ascending", "view"] as const).some(key => patch[key] !== undefined && patch[key] !== current[key])) next.page = 1;
      if (patch.population !== undefined && patch.population !== current.population && patch.view === undefined) {
        const comparison = researchComparisonPolicy(a.rows, a);
        if ((patch.population === "all" || comparison.populations.some(item => item.key === patch.population))
          && defaultChartView(comparison, patch.population) === "table") next.view = "table";
      }
      publish(next);
    },
    reset: () => publish(defaults(a)),
  };
}
