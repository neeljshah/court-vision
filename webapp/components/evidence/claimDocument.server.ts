// claimDocument.server.ts -- the sections of docs/evidence/<slug>.md that lib/evidence.server does
// not render, for the claim page. Split from lib/claimBrief.server.ts. Server-only (node:fs).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { rewriteEvidenceLinks } from "@/lib/evidenceLinks";
import { listClaimSlugs, omittedHeadings, RETRACTION_SLUG } from "@/lib/evidence.server";
import { RETRACTED_TOKENS } from "@/lib/packetVerdicts";

const ROOT = join(process.cwd(), "..");

export type DocSection = { heading: string; md: string };
/** Text written to a hirer, not to a reader checking a claim; it stays in the source document. */
export const ADDRESSED_TO_HIRERS = /hire signal|hiring|recruiter|interview|\bemployer|teams hire/i;

/**
 * The sections of the claim's document that buildClaimPage drops (most of the tables live there).
 * `kept` holds back a section that quotes a withdrawn figure or is addressed to a hirer: the page
 * names it and links the document. Images and figure captions are cut: the page shows them itself.
 */
export function restOfDocument(slug: string): { sections: DocSection[]; kept: string[] } {
  if (!/^[a-z0-9-]+$/.test(slug)) return { sections: [], kept: [] };
  const file = join(ROOT, "docs", "evidence", `${slug}.md`);
  if (!existsSync(file)) return { sections: [], kept: [] };
  const body = rewriteEvidenceLinks(
    readFileSync(file, "utf-8").replace(/\r\n/g, "\n").split("<!-- nav-footer -->")[0],
    new Set([...listClaimSlugs(), RETRACTION_SLUG]), process.env.NEXT_PUBLIC_BASE_PATH || "");
  const sections: DocSection[] = [];
  const kept: string[] = [];
  const parts = body.split(/^## +(.+)$/m);
  const wanted = new Set(omittedHeadings(body));
  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i].trim();
    if (!wanted.has(heading)) continue;
    const md = parts[i + 1].replace(/!\[[^\]]*\]\([^)]+\)/g, "").replace(/\*Figure:[\s\S]*?\*(?=\s*(?:\n\n|$))/g, "").trim();
    if (ADDRESSED_TO_HIRERS.test(`${heading} ${md}`) || RETRACTED_TOKENS.some((t) => md.includes(t))) kept.push(heading);
    else sections.push({ heading, md });
  }
  return { sections, kept };
}
