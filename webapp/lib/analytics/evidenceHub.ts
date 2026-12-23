import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { integrityRegistrySummary, noticesForModules } from "./dataIntegrity";

const SHOWCASE_DATA = join(process.cwd(), "public", "data", "showcase");
const SHOWCASE_IMAGES = join(process.cwd(), "public", "img", "showcase");
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const REPOSITORY = "https://github.com/neeljshah/court-vision";

type ManifestModule = {
  id: string;
  title: string;
  one_line?: string;
  out_path?: string;
  chart_path?: string | null;
  status?: string;
  as_of?: string | null;
  evidence_page?: string | null;
};

export type EvidenceChart = {
  id: string;
  title: string;
  description: string;
  status: "published" | "partial" | "under-review";
  asOf: string | null;
  imageSrc: string;
  sourceUrl: string;
  evidenceUrl: string | null;
};

function publicUrl(path: string): string {
  return `${REPOSITORY}/blob/master/${path}`;
}

function safePath(path: string | undefined): string | null {
  if (!path || path.includes("..") || path.startsWith("/")) return null;
  return path;
}

/** The manifest sentence, else the module's published insight, else the caller's generic line. */
export function moduleDescription(id: string, oneLine: string | undefined, fallback: string): string {
  const value = (oneLine || "").trim();
  if (value && !/^descriptive only$/i.test(value) && !/^[A-Z][A-Z0-9_ -]*$/.test(value)) return value;
  try {
    const insight = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "insights", `${id}.json`), "utf8")) as { headline_insight?: unknown };
    if (typeof insight.headline_insight === "string" && insight.headline_insight.trim()) return insight.headline_insight.trim();
  } catch { /* no published insight for this module */ }
  return fallback;
}

/** Composed artifacts the integrity receipt still lists as awaiting recomposition. */
const awaitingRecomposition = new Set(integrityRegistrySummary.derivedArtifactsUnderReview.map((entry) => entry.artifact));

/** Reads the public manifest and admits only image assets staged for the site. */
export function getEvidenceCharts(): EvidenceChart[] {
  let modules: ManifestModule[] = [];
  try {
    const raw = JSON.parse(readFileSync(join(SHOWCASE_DATA, "site_manifest.json"), "utf8")) as {
      modules?: ManifestModule[];
    };
    modules = Array.isArray(raw.modules) ? raw.modules : [];
  } catch {
    return [];
  }

  return modules.flatMap((item) => {
    const chartPath = safePath(item.chart_path || undefined);
    const sourcePath = safePath(item.out_path);
    if (!chartPath || !sourcePath || !/^[a-z0-9_]+$/.test(item.id)) return [];
    const imageName = basename(chartPath);
    if (!existsSync(join(SHOWCASE_IMAGES, imageName))) return [];
    return [{
      id: item.id,
      title: item.title,
      description: awaitingRecomposition.has(item.id) ? noticesForModules([item.id])[0].summary
        : moduleDescription(item.id, item.one_line, "Published chart; see the linked source module for its recorded method."),
      status: item.status === "under-review" || awaitingRecomposition.has(item.id) ? "under-review" : item.status === "partial" ? "partial" : "published",
      asOf: item.as_of || null,
      imageSrc: `${BASE_PATH}/img/showcase/${imageName}`,
      sourceUrl: publicUrl(sourcePath),
      evidenceUrl: safePath(item.evidence_page || undefined) ? publicUrl(item.evidence_page!) : null,
    }];
  });
}

export const evidenceRepositoryUrl = REPOSITORY;
