"use client";

import { useRef, useState } from "react";
import { searchText } from "@/lib/analytics/searchText";

type PackLink = { id: string; label: string; count: number };

function applyFilter(query: string) {
  const normalized = searchText(query).trim();
  let cards = 0;
  document.querySelectorAll<HTMLElement>("[data-name]").forEach((item) => {
    const matches = !normalized || searchText(item.dataset.name ?? "").includes(normalized);
    item.style.display = matches ? "" : "none";
    if (matches && item.classList.contains("pl-card")) cards++;
  });

  // Only table sections carry a pack ID. Analysis cards can repeat a profile
  // under a different name, and calibration has nested section headings.
  const byPack = new Map<string, { id: string; count: number }>();
  let rows = 0;
  document.querySelectorAll<HTMLElement>(".pl-fsec").forEach((section) => {
    const count = [...section.querySelectorAll<HTMLElement>("[data-name]")]
      .filter(item => item.style.display !== "none").length;
    section.style.display = count ? "" : "none";
    const pack = section.dataset.pack;
    if (!pack || !count) return;
    rows += count;
    const first = byPack.get(pack);
    if (first) first.count += count;
    else byPack.set(pack, { id: section.id, count });
  });
  return normalized ? { rows, cards, byPack } : null;
}

function summary(rows: number, cards: number) {
  if (!rows && !cards) return "No matching rows or analysis cards.";
  return `${rows.toLocaleString("en-US")} matching table ${rows === 1 ? "row" : "rows"} and ${cards} analysis ${cards === 1 ? "card" : "cards"}.`;
}

export function EntityFilter({ packs }: { packs: PackLink[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<ReturnType<typeof applyFilter>>(null);
  const links = results ? packs.flatMap(({ id, label }) => {
    const match = results.byPack.get(id);
    return match ? [{ ...match, label }] : [];
  }) : packs;

  function clear() {
    if (!input.current) return;
    input.current.value = "";
    setResults(applyFilter(""));
    input.current.focus();
  }

  return <>
    <input
      ref={input}
      id="plsearch"
      type="search"
      className="pl-search"
      placeholder="Filter entities by name..."
      aria-label="Filter entities by name"
      autoComplete="off"
      onChange={(event) => setResults(applyFilter(event.currentTarget.value))}
    />
    <div className="pl-filter-info">
      <span role="status" aria-atomic="true">{results && summary(results.rows, results.cards)}</span>
      {results && <button type="button" onClick={clear}>Clear filter</button>}
    </div>
    {links.length > 0 && <nav aria-label="Jump to a pack" className="pl-jump">
      {links.map(({ id, label, count }) => (
        <a key={id} href={`#${id}`}>{label}<span className="n">{count.toLocaleString("en-US")}</span></a>
      ))}
    </nav>}
  </>;
}
