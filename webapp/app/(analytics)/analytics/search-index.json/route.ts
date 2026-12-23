import { snapshot } from "@/lib/analytics/labHelpers";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { loadPapers } from "@/lib/analytics/papers.server";
import { resolveRedirect } from "@/lib/redirects";
import { getLibraryEntries } from "@/lib/analytics/libraryData";
import { inspectorSearchRecords } from "@/lib/analytics/analysisDestinations";
export const dynamic = "force-static";
// Site-root pages, listed here once (the palette adds only the papers hub).
const SITE_PAGES: Array<[href: string, title: string, keywords?: string[]]> = [
  ["/", "Home"], ["/games", "Games"], ["/desk", "Desk"], ["/desk/health", "Desk health"], ["/paper-trading", "Paper record"],
  ["/evidence", "Evidence"], ["/evidence/retractions", "Retraction record"], ["/receipts", "Receipts"],
  ["/about", "About CourtVision"], ["/how-it-works", "How it works"], ["/methodology", "Methodology"], ["/graveyard", "Graveyard"],
  // Plain static pages in public/ (no RSC payload, so a palette jump ends in a full page load).
  ["/soccer-tracking", "Football tracking", ["soccer", "computer vision", "video"]], ["/tracking", "Tracking plan by sport", ["computer vision", "video"]],
];
function abbrev(id: string): string {
  const artifact = snapshot<{ abbrev?: string; index_card?: { abbrev?: string } }>(id);
  return artifact.abbrev || artifact.index_card?.abbrev || "";
}
export function GET() {
  const original = snapshot<{ records: unknown[] }>("search_records");
  const derived = getResearchAnalyses().map(a => ({
    id: `research-${a.id}`, title: a.title, subtitle: `${a.sport.toUpperCase()} / ${a.category} / Derived analysis`,
    href: `/analytics/research/${a.id}`, type: "module",
    keywords: [a.sport, a.category, a.description, a.source, ...a.fields.map(f => f.label)],
  }));
  const papers = loadPapers().map(p => ({
    id: `paper-${p.slug}`, title: p.title, subtitle: "Working paper", href: `/analytics/papers/${p.slug}`, type: "module",
    keywords: ["paper", "working paper", p.slug],
  }));
  const pages = SITE_PAGES.map(([href, title, keywords = []]) => ({
    id: `site-${href === "/" ? "home" : href.slice(1).replace(/\//g, "-")}`, title, subtitle: "Site page", href, type: "page", keywords: [title.toLowerCase(), ...keywords],
  }));
  const library = getLibraryEntries();
  const explainers = library.filter(entry => entry.kind === "explainer").map(entry => ({
    id: `explainer-${entry.id}`, title: entry.title, subtitle: "Explainer", href: entry.href.replace(/\/+$/, ""), type: "module",
    keywords: ["explainer", entry.keywords, entry.description],
  }));
  // The frozen module records carry no keywords; take the sport, topic, summary and stat abbreviation from the library.
  const moduleKeywords = new Map<string, string[]>(library.filter(entry => entry.kind === "source").map(entry =>
    [`module:${entry.id}`, [entry.sport, entry.category, entry.description, abbrev(entry.id)].filter(Boolean)] as const));
  // Drop frozen records that now resolve to a redirect stub (/analytics, /analytics/findings/retraction).
  const kept = (original.records as Array<{ id: string; href: string }>).filter(r => resolveRedirect(r.href.replace(/\/+$/, "") || "/") === null)
    .map(r => moduleKeywords.has(r.id) ? { ...r, keywords: moduleKeywords.get(r.id) } : r);
  return Response.json({ records: [...kept, ...derived, ...papers, ...explainers, ...pages, ...inspectorSearchRecords()] });
}
