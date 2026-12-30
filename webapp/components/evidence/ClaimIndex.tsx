// ClaimIndex.tsx -- the 4-bucket claim index: each row is the claim in one plain sentence and
// its number (lib/claimBrief.server, the same text its page opens with). A claim without a brief
// falls back to the index's own teaser and receipt label. Links out to /evidence/<slug> through
// lib/evidenceLinks.claimHref (the retired retraction-story slug lands on /evidence/retractions/).
// Server component.

import Link from "next/link";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import type { ClaimIndex as ClaimIndexData } from "@/lib/evidence.server";
import { claimBrief } from "@/lib/claimBrief.server";
import { claimHref } from "@/lib/evidenceLinks";
import { excerpt } from "@/lib/analytics/papers";

// Plain headings; the bucket keys stay as evidence_index.json writes them.
const HEADING: Record<string, string> = {
  "Self-refutation & honesty": "Checks on my own results",
  "Calibration & market": "Forecasts against the market",
  "Engineering depth": "How it is built",
  "Frontier measurements": "Exploratory measurements",
};

export const bucketHeading = (name: string) => HEADING[name] ?? name;
export const bucketId = (name: string) => bucketHeading(name).toLowerCase().replace(/[^a-z]+/g, "-");

export function ClaimIndex({ data }: { data: ClaimIndexData }) {
  return (
    <div className="flex flex-col gap-6">
      {data.buckets.map((bucket) => (
        <div key={bucket.name} id={bucketId(bucket.name)} className="scroll-mt-20"><Panel>
          <PanelHead title={bucketHeading(bucket.name)} />
          <ul className="divide-y divide-border" role="list">
            {bucket.claims.map((c) => {
              const brief = claimBrief(c.slug);
              const text = brief?.says ?? (c.claim ? excerpt(c.claim) : "");
              return (
              <li key={c.slug} className="flex items-start justify-between gap-4 px-3 py-2.5 hover:bg-surface-2">
                <Link href={claimHref(c.slug)} className="block min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground">{brief?.title ?? c.title.split(" -- ")[0]}</div>
                  {text && <div className="mt-0.5 text-[13px] text-muted-foreground">{text}</div>}
                  {brief?.number && (
                    <div className="mt-1 text-[13px] text-foreground">
                      <span className="font-data tabular-nums">{brief.number.number}</span>{" "}
                      <span className="text-muted-foreground">{brief.number.of}</span>
                    </div>
                  )}
                  {brief && (
                    <div className="mt-1 text-xs text-muted-foreground" data-role="check">
                      {brief.commands ? "You can check this in a public clone" : "Private code or data: you can read it, not re-run it"}
                    </div>
                  )}
                  {/* Receipt labels alone do not identify a gate-ledger source. */}
                  {!brief && <div className="mt-0.5 font-data text-[11px] text-faint">{c.receipt.label}</div>}
                  {c.receipt.label === "DESCRIPTIVE_ONLY" && (
                    <div className="mt-0.5 text-[11px] text-faint"><span className="font-data">DESCRIPTIVE_ONLY</span> (describes past data, not a forecast)</div>
                  )}
                </Link>
                <div className="shrink-0 pt-0.5">
                  <ReceiptChip
                    sourceArtifact={brief?.file ?? c.receipt.source ?? "not yet measured"}
                    // The index has no per-claim date; the full receipt with
                    // its real as-of date lives on the claim page.
                    asOf={brief || c.receipt.source ? "see claim page" : null}
                    // Pending unless the index says edge_claimed:false explicitly (lib/evidence.server).
                    verified={c.edgeClaimed ? undefined : c.verified}
                  />
                </div>
              </li>
              );
            })}
          </ul>
        </Panel></div>
      ))}
    </div>
  );
}
