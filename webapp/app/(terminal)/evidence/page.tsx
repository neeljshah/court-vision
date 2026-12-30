// app/evidence/page.tsx -- Evidence index: the 4-bucket claim index.
// Server component, staged JSON only (evidence_index.json via evidence.server.ts).

import { buildClaimIndex } from "@/lib/evidence.server";
import { ClaimIndex, bucketHeading, bucketId } from "@/components/evidence/ClaimIndex";
import { BarRows } from "@/components/evidence/BarRows";
import { Contents } from "@/components/evidence/Contents";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { claimBrief } from "@/lib/claimBrief.server";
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

/** The claims sorted by what a reader can do with them; every claim falls in exactly one row. */
function checkable() {
  const briefs = INDEX.buckets.flatMap((b) => b.claims).map((c) => claimBrief(c.slug));
  const some = (f: (b: NonNullable<(typeof briefs)[number]>) => boolean) => briefs.filter((b) => b && f(b)).length;
  return [
    { label: "A number and a command that prints it", v: some((b) => Boolean(b.number && b.commands)) },
    { label: "A command, but no single number", v: some((b) => !b.number && Boolean(b.commands)) },
    { label: "Reading only: no public command", v: briefs.filter((b) => !b?.commands).length },
  ];
}

export default function EvidencePage() {
  const index = INDEX;
  const check = checkable();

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
        <>
          <Panel>
            <PanelHead title="what you can check yourself" />
            <div className="p-4">
              <BarRows level={3} chart={{
                title: `${check[0].v + check[1].v} of ${index.claimCount} claims come with a command that runs in a public clone`,
                unit: "Number of claims",
                max: index.claimCount,
                rows: check.map((c) => ({ label: c.label, bars: [{ value: c.v, text: String(c.v) }] })),
                caption: "Most commands print a number from a saved result file, or run that result's own check. They do not rebuild it from raw data, which is private.",
              }} />
            </div>
          </Panel>
          <Contents items={index.buckets.map((b) => ({ id: bucketId(b.name), label: `${bucketHeading(b.name)} (${b.claims.length})` }))} />
          <ClaimIndex data={index} />
        </>
      )}
    </div>
  );
}
