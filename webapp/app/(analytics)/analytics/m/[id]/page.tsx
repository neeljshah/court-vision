import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleDetail } from "@/components/analytics/modules/ModuleDetail";
import { getTimingModuleEvidence } from "@/lib/analytics/timingModuleEvidence";
import { moduleMeta } from "@/lib/seo/families";
import { fullLine } from "@/components/analytics/fullLine.server";

const data = join(process.cwd(), "public", "data");
export type Mod = { id: string; title: string; one_line?: string; out_path: string; chart_path?: string; status: string; as_of: string };
export type Cite = { field?: string; value?: unknown; path?: string };
export type Insight = { title?: string; headline_insight?: string; what_it_means?: string; how_to_read?: string; caveat?: string; cited?: Cite[] };
export type Out = Record<string, unknown>;
const readJson = <T,>(path: string): T | null => { try { return JSON.parse(readFileSync(path, "utf-8")) as T; } catch { return null; } };
const manifest = () => readJson<{ modules: Mod[] }>(join(data, "showcase", "site_manifest.json"));
// A one_line cut off with "..." gives way to the insight headline, then to the module's own full sentence.
const subtitle = (mod: Mod, insight: Insight | null) => {
  const line = mod.one_line?.trim() || "";
  const flag = /^descriptive[ _-]?only\.?$/i.test(line);
  return line && !flag && !line.endsWith("...") ? line : insight?.headline_insight?.trim() || (flag ? "" : fullLine(mod.id, line));
};
export function generateStaticParams() { return (manifest()?.modules || []).map(mod => ({ id: mod.id })); }
export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const mod = manifest()?.modules.find(item => item.id === params.id);
  if (!mod) return { title: "Module", description: "Published analytics module" };
  const insight = readJson<Insight>(join(data, "insights", `${mod.id}.json`));
  const out = readJson<Out>(join(data, "showcase", `${mod.id}.json`)) || {};
  const timing = getTimingModuleEvidence(mod.id, out);
  return moduleMeta({ id: mod.id, title: timing?.title || insight?.title || (typeof out.stat_name === "string" && out.stat_name) || mod.title, summary: timing?.summary || subtitle(mod, insight),
    status: mod.status, asOf: mod.as_of, descriptive: out.descriptive_only === true });
}
export default function ModulePage({ params }: { params: { id: string } }) {
  const mod = manifest()?.modules.find(item => item.id === params.id);
  if (!mod) notFound();
  const out = readJson<Out>(join(data, "showcase", `${mod.id}.json`)) || {};
  const insight = readJson<Insight>(join(data, "insights", `${mod.id}.json`));
  return <ModuleDetail mod={mod} out={out} insight={insight} subtitle={subtitle(mod, insight)} />;
}
