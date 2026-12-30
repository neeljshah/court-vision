// app/evidence/page.tsx -- Evidence index: the 4-bucket claim index.
// Server component, staged JSON only (evidence_index.json via evidence.server.ts).

import { buildClaimIndex } from "@/lib/evidence.server";
import { ClaimIndex } from "@/components/evidence/ClaimIndex";
import Link from "next/link";
import { EvidenceHubLinks } from "@/components/shell/EvidenceHubLinks";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

// Counts come from the staged evidence_index.json so the description cannot
// drift from the page (it once said 22 while the index held 23).
const INDEX = buildClaimIndex();

export const metadata: Metadata = pageMeta("/evidence/", {
  title: "Evidence: what was built and measured",
  description:
    `${INDEX.claimCount} pages on what was built or measured, how it was checked, and the file each one comes from. No return or profit is claimed.`,
});

export default function EvidencePage() {
  const index = INDEX;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header>
        <p className="microlabel">evidence / claim index</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Evidence
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This is the place to check a claim. Each of the {index.claimCount} pages below opens with
          the claim in one sentence, its number and sample, the file it is read from, and how to
          check it yourself; where the code is private, the page says so. No model here scored
          better than the closing price, and no return or profit is claimed.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Short on time? Take the <Link href="/start/" className="text-foreground underline underline-offset-2">five-minute tour</Link>,
          or read the <Link href="/evidence/retractions/" className="text-foreground underline underline-offset-2">figures I withdrew</Link>.
        </p>
      </header>

      <EvidenceHubLinks />

      {index.buckets.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          evidence_index.json unavailable on this clone.
        </p>
      ) : (
        <ClaimIndex data={index} />
      )}
    </div>
  );
}
