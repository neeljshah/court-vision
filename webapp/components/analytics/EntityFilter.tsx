"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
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

  useLayoutEffect(() => {
    const field = input.current;
    const directory = field?.parentElement;
    if (!field || !directory) return;

    // A card and a table row can link to the same profile. Restore the
    // specific result the user opened, keeping the query off the URL.
    const saved = window.history.state?.cvDirectoryReturn;
    let frame: number | undefined;
    if (typeof saved?.query === "string" && typeof saved.href === "string") {
      const selector = saved.card ? "a.pl-card[data-name]" : "tr[data-name] a";
      const link = [...directory.querySelectorAll<HTMLAnchorElement>(selector)]
        .find(item => item.getAttribute("href") === saved.href);
      if (link) {
        field.value = saved.query;
        setResults(applyFilter(field.value));
        frame = window.requestAnimationFrame(() => {
          if (field.value !== saved.query || !link.getClientRects().length) return;
          link.focus({ preventScroll: true });
          const box = link.getBoundingClientRect();
          if (box.top < 64 || box.bottom > window.innerHeight) link.scrollIntoView({ block: "center" });
        });
      }
    }

    function remember(event: MouseEvent) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link?.matches("a.pl-card[data-name], tr[data-name] a") || !field) return;
      const cvDirectoryReturn = {
        query: field.value, href: link.getAttribute("href"), card: link.classList.contains("pl-card"),
      };
      window.history.replaceState({ ...window.history.state, cvDirectoryReturn }, "");
    }

    // Capture before Next navigates away from this history entry.
    directory.addEventListener("click", remember, true);
    return () => {
      directory.removeEventListener("click", remember, true);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, []);

  function filter(query: string) {
    if (window.history.state?.cvDirectoryReturn) {
      const state = { ...window.history.state };
      delete state.cvDirectoryReturn;
      window.history.replaceState(state, "");
    }
    setResults(applyFilter(query));
  }

  function clear() {
    if (!input.current) return;
    input.current.value = "";
    filter("");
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
      onChange={(event) => filter(event.currentTarget.value)}
    />
    <div className="pl-filter-info">
      <span role="status" aria-atomic="true">{results && summary(results.rows, results.cards)}</span>
      {results && <button type="button" onClick={clear}>Clear filter</button>}
    </div>
    {links.length > 0 && <nav aria-label="Jump to a pack" className="pl-jump">
      {links.map(({ id, label, count }) => (
        <Link key={id} href={`#${id}`} prefetch={false}>{label}<span className="n">{count.toLocaleString("en-US")}</span></Link>
      ))}
    </nav>}
  </>;
}
