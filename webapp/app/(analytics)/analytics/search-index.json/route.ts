import { snapshot } from "@/lib/analytics/labHelpers";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { loadPapers } from "@/lib/analytics/papers.server";
import { resolveRedirect } from "@/lib/redirects";
import { getLibraryEntries } from "@/lib/analytics/libraryData";
import { inspectorSearchRecords } from "@/lib/analytics/analysisDestinations";
import { buildClaimIndex, RETRACTION_SLUG } from "@/lib/evidence.server";
import { claimBrief } from "@/lib/claimBrief.server";
export const dynamic = "force-static";
// Site-root pages, listed here once (the palette adds only the papers hub).
const SITE_PAGES: Array<[href: string, title: string, keywords?: string[]]> = [
  ["/", "Home"], ["/start", "Five minutes with this project", ["tour", "start here", "reviewer"]], ["/analytics", "Analytics by question"], ["/games", "Games"], ["/desk", "Desk"], ["/desk/health", "Desk health"], ["/paper-trading", "Paper record"],
  ["/desk/execution", "Execution (paper)"], ["/desk/ingame", "How in-game works"], ["/desk/model-cards", "How the models work", ["model cards"]],
  ["/evidence", "Evidence"], ["/evidence/retractions", "Retraction record"], ["/receipts", "Receipts"],
  ["/about", "About CourtVision"], ["/how-it-works", "How it works"], ["/methodology", "Methodology"], ["/faq", "Questions a reviewer asks", ["faq", "questions"]], ["/verify", "Check a result yourself", ["verify", "reproduce", "recompute"]], ["/changelog", "What changed", ["changelog", "releases"]], ["/graveyard", "Rejected ideas", ["graveyard", "nulls", "rejects"]],
  // Plain static pages in public/ (no RSC payload, so a palette jump ends in a full page load).
  ["/soccer-tracking", "Football tracking", ["soccer", "computer vision", "video"]], ["/soccer-tracking/players", "Football tracking: the players", ["soccer", "players", "line-ups"]], ["/soccer-tracking/matches", "Football tracking: match by match", ["soccer", "matches", "broadcasts"]], ["/tracking", "Tracking plan by sport", ["computer vision", "video"]],
];
// Two frozen records keep an old page name: show the current one, keep the old as a keyword.
const RETITLED: Record<string, string> = {
  "/analytics/forecaster": "In-game versus pregame forecasts", "/analytics/the-loop": "How proposed signals are tested",
};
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
  // The retraction story is a redirect to /evidence/retractions, which SITE_PAGES already lists.
  const claims = buildClaimIndex().buckets.flatMap(b => b.claims).filter(c => c.slug !== RETRACTION_SLUG).map(c => ({
    id: `evidence-${c.slug}`, title: claimBrief(c.slug)?.title ?? c.title.split(" -- ")[0].trim(), subtitle: "Evidence claim", href: `/evidence/${c.slug}`, type: "module",
    keywords: ["evidence", c.slug.replace(/-/g, " "), c.title, c.claim],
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
  // Drop the frozen "Home" record for /analytics (SITE_PAGES lists it) and records that resolve to a redirect stub.
  const kept = (original.records as Array<{ id: string; href: string; title: string; keywords: string[] }>).filter(r => r.href.replace(/\/+$/, "") !== "/analytics" && resolveRedirect(r.href.replace(/\/+$/, "") || "/") === null)
    .map(r => moduleKeywords.has(r.id) ? { ...r, keywords: moduleKeywords.get(r.id) } : RETITLED[r.href] ? { ...r, title: RETITLED[r.href], keywords: [...r.keywords, r.title] } : r);
  return Response.json({ records: [...kept, ...derived, ...papers, ...explainers, ...claims, ...pages, ...inspectorSearchRecords()] });
}
