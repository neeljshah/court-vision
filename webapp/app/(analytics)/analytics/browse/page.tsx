import type { Metadata } from "next";
import LibraryExplorer from "@/components/analytics/library/LibraryExplorer";
import { LibraryIndex } from "@/components/analytics/library/LibraryIndex";
import { libraryDateLabel } from "@/components/analytics/library/dateLabels";
import { asOfDate } from "@/lib/analytics/format";
import { SPORTS } from "@/lib/analytics/dashboardTypes";
import { getLibraryEntries } from "@/lib/analytics/libraryData";
import type { LibraryEntry } from "@/lib/analytics/libraryTypes";
import "../workspace.css";
import "./library.css";
import { pageMeta } from "@/lib/seo/meta";
export const metadata: Metadata = pageMeta("/analytics/browse/", { title: "Analytics library", description: "Explore source modules and derived sports analyses. Search formulas, compare measurements, and inspect the evidence." });
const dateOf = (entry: LibraryEntry) => {
  const date = asOfDate(entry.asOf);
  return !date || /^(unknown|not published)$/i.test(date) ? "date not published" : `${libraryDateLabel(entry).toLowerCase()} ${date}`;
};
export default function BrowsePage() {
  const entries = getLibraryEntries();
  const groups = [...SPORTS.filter(({ id }) => id !== "all"), SPORTS.find(({ id }) => id === "all")!].map(({ id, label }) => ({
    label: id === "all" ? "Across sports" : label,
    items: entries.filter((entry) => entry.sport === id).sort((a, b) => a.title.localeCompare(b.title, "en")).map((entry) => [entry.href, entry.title, entry.kindLabel, dateOf(entry)]),
  })).filter(({ items }) => items.length);
  return <><LibraryExplorer entries={entries} /><LibraryIndex groups={groups} /></>;
}
