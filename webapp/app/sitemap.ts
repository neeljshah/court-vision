// Build-time sitemap for the unified site. Static export emits /court-vision/sitemap.xml.
// Lists every kept section route plus the search index, research and paper pages; drops
// every retired route (lib/redirects.ts: stub pages and retired dynamic families) and any
// root whose page.tsx does not exist in this build. URLs are absolute (origin + basePath).
import type { MetadataRoute } from "next";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { findingsIndex } from "@/lib/analytics/findingsIndex";
import { loadPapers } from "@/lib/analytics/papers.server";
import { resolveRedirect } from "@/lib/redirects";
import { sitemapFamilies } from "@/lib/sitemapFamilies.server";

export const dynamic = "force-static";

const ORIGIN = process.env.NEXT_PUBLIC_SITE_URL || "https://neeljshah.github.io";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// Section roots, grouped by section.
const ROOTS = [
  "/", "/start", "/games",
  "/desk", "/desk/health", "/paper-trading",
  "/analytics", "/analytics/calibration", "/analytics/state-reliability", "/analytics/forecaster", "/analytics/compare",
  "/analytics/score-decomposition", "/analytics/residual-anatomy", "/analytics/observation-dependence",
  "/analytics/cross-sport-comparability", "/analytics/state-contrasts",
  "/analytics/papers", "/analytics/findings", "/analytics/novel", "/analytics/lab", "/analytics/players",
  "/analytics/browse", "/analytics/pitch-sequencing", "/analytics/blowout-timing", "/analytics/count-context",
  "/analytics/ask", "/analytics/research", "/analytics/explainers", "/analytics/the-loop",
  "/analytics/evidence", "/evidence", "/evidence/retractions", "/receipts",
  "/about", "/how-it-works", "/methodology", "/faq", "/verify", "/changelog",
  "/graveyard", "/desk/execution", "/desk/ingame", "/desk/model-cards",
  "/soccer-tracking", "/soccer-tracking/details", "/soccer-tracking/players", "/soccer-tracking/matches", "/tracking", "/tracking/basketball",
];

/** True when a page.tsx in either route group, or a plain public/<route>/index.html, backs this route. */
function exists(route: string): boolean {
  const rel = route === "/" ? "" : route.slice(1);
  return ["(terminal)", "(analytics)"].some((g) => existsSync(join(process.cwd(), "app", g, rel, "page.tsx")))
    || (rel !== "" && existsSync(join(process.cwd(), "public", rel, "index.html")));
}

/** Kept = not a redirect stub and not inside a retired dynamic family; /paper/<fill> pages are real, /paper is a stub. */
const isKept = (h: string) => h.startsWith("/paper/") || resolveRedirect(h) === null;

/** lastmod only from an artifact as_of; everything else omits it. /paper-trading also shows the desk
 *  record, which is newer than the fills file, so it omits lastmod too. */
function lastmod(h: string, f: ReturnType<typeof sitemapFamilies>): Date | undefined {
  const v = h.startsWith("/paper/") ? f.fillsAsOf : h.startsWith("/games/") ? f.gamesAsOf : undefined;
  const d = v ? new Date(v) : undefined;
  return d && !isNaN(d.getTime()) ? d : undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  let hrefs: string[] = [];
  try {
    const raw = readFileSync(join(process.cwd(), "public", "data", "showcase", "search_records.json"), "utf-8");
    hrefs = (JSON.parse(raw).records as Array<{ href: string }>).map((r) => r.href.replace(/\/+$/, ""));
  } catch {
    hrefs = []; // missing index: still emit the section roots
  }
  const research = getResearchAnalyses().map((a) => `/analytics/research/${a.id}`);
  const papers = loadPapers().map((p) => `/analytics/papers/${p.slug}`);
  const findings = findingsIndex.map((x) => `/analytics/findings/${x.slug}`); // retired slugs fall out in isKept
  const f = sitemapFamilies();
  const seen = new Set<string>();
  const urls: MetadataRoute.Sitemap = [];
  for (const h of [...ROOTS.filter(exists), ...hrefs, ...findings, ...research, ...papers,
    ...f.claims, ...f.fills, ...f.receipts, ...f.explainers, ...f.games]) {
    if (seen.has(h) || !isKept(h)) continue;
    seen.add(h);
    urls.push({
      // trailingSlash: true -> the canonical exported page ends in "/".
      url: `${ORIGIN}${BASE}${h === "/" ? "/" : `${h}/`}`,
      lastModified: lastmod(h, f),
      changeFrequency: "weekly",
      priority: h === "/" ? 1 : ROOTS.includes(h) ? 0.8 : 0.6,
    });
  }
  return urls;
}
