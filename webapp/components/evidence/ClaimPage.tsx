// ClaimPage.tsx -- one evidence claim, rendered from parsed markdown + the staged
// artifact index (props built by lib/evidence.server buildClaimPage). Opens with the
// brief (lib/claimBrief.server): the claim in one sentence, its number, sample, interval
// and file, and the command that prints it. Then a contents list, a chart where the file holds
// something to compare (claimCharts.server), the document's own words, the Receipts table
// (artifact chips resolved at build time), the figures, the remaining sections of the document
// (open; each can be folded) and its reproduce block. Server component; the only client islands
// are the ReceiptChip and ReproduceBlock it mounts.
//
// Honesty: status VALIDATION_PENDING (md absent on this clone) renders the amber
// pending banner and the index teaser instead of fabricated prose. Every cited
// JSON gets a real receipt chip (as_of/verdict/verified) or an honest pending chip
// when it was not staged. No dollar-edge language is introduced here.

import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { HonestBanner } from "@/components/showcase/HonestBanner";
import { ReproduceBlock } from "@/components/showcase/ReproduceBlock";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import type { ClaimPageProps } from "@/lib/evidence.server";
import { claimBrief } from "@/lib/claimBrief.server";
import { ADDRESSED_TO_HIRERS, restOfDocument } from "./claimDocument.server";
import { chipForArtifact, isPrivateArtifact, needsPrivateEngine, pngSize } from "./claimFiles.server";
import { claimChart } from "./claimCharts.server";
import { BarRows } from "./BarRows";
import { Contents } from "./Contents";
import { Prose } from "./Prose";
import { blobUrl } from "./kit";
import { ClaimBriefPanel } from "./ClaimBriefPanel";
import { ReceiptTable, type ReceiptTableRow } from "./ReceiptTable";
import { FigureWithSource } from "./FigureWithSource";
import { inline } from "./inline";

// Public origin blob base -- for the honest "see evidence page source" fallback
// chip when a claim resolves no staged JSON receipt. (Matches RetractionCard.)
const REPO_BLOB = "https://github.com/neeljshah/court-vision/blob/master/";

/** A page section the contents list can link to. */
function Anchor({ id, children }: { id: string; children: ReactNode }) {
  return <div id={id} className="scroll-mt-20">{children}</div>;
}

function Section({ id, title, md }: { id: string; title: string; md: string }) {
  if (!md.trim()) return null;
  return (
    <Anchor id={id}>
      <Panel>
        <PanelHead title={title} />
        <div className="p-4">
          <Prose md={md} />
        </div>
      </Panel>
    </Anchor>
  );
}

export function ClaimPage(props: ClaimPageProps) {
  if (!props.slug) notFound();
  const privateCommands = needsPrivateEngine(props.reproduce ?? "");
  const pending = props.status === "VALIDATION_PENDING";
  const brief = claimBrief(props.slug);
  const chart = claimChart(props.slug);
  const rest = restOfDocument(props.slug);
  // Prose written to a hirer stays in the source document; the page names it as left out.
  const forReader = (md: string) => (ADDRESSED_TO_HIRERS.test(md) ? "" : md);
  const claim = brief ? forReader(props.claim) : props.claim;
  const whyMatters = forReader(props.whyMatters);
  const lede = brief ? forReader(props.lede) : "";
  const leftOut = [
    ...(props.claim && !claim ? ["The claim, as the document words it"] : []),
    ...(props.whyMatters && !whyMatters ? ["Why this matters"] : []),
    ...rest.kept,
  ];

  const receiptRows: ReceiptTableRow[] = props.receipts.map((r) => ({
    label: r.guarantee,
    value: r.receipt || undefined,
    artifact: r.artifact.trim(),
    chip: chipForArtifact(r.artifact),
    isPrivate: isPrivateArtifact(r.artifact),
  }));
  // Fresh-clone / 2-column tables yield no parsed receipts: fall back to the
  // index's cited artifacts so every claim still shows where to look.
  const citedRows: ReceiptTableRow[] =
    receiptRows.length === 0
      ? props.citedArtifacts.map((a) => ({
          label: "",
          artifact: a.trim(),
          chip: chipForArtifact(a),
        }))
      : [];

  const heroChip = chipForArtifact(props.strongestReceipt.source);

  // Honest fallback: a claim whose md carries no receipt table, whose index row
  // cites no artifacts, and whose strongest receipt has no JSON source resolves
  // to zero chips. Rather than a blank, point to the evidence doc on the public
  // origin -- never a fabricated number.
  const noReceipts =
    receiptRows.length === 0 && citedRows.length === 0 && !heroChip;
  const fallbackRows: ReceiptTableRow[] = noReceipts
    ? [
        {
          label: "",
          artifact: `docs/evidence/${props.slug}.md`,
          chip: {
            sourceArtifact: `docs/evidence/${props.slug}.md`,
            asOf: null,
            verified: "validation_pending",
            href: `${REPO_BLOB}docs/evidence/${props.slug}.md`,
          },
        },
      ]
    : [];
  const tableRows =
    receiptRows.length > 0
      ? receiptRows
      : citedRows.length > 0
        ? citedRows
        : fallbackRows;

  const claimText = [lede, claim].filter(Boolean).join("\n\n");
  const contents = ([
    ["chart", "Chart", chart],
    ["claim", "The claim in the document", claimText.trim()],
    ["how", "How it works", props.howItWorks.trim()],
    ["files", "Files behind it", tableRows.length],
    ["details", "Details and tables", rest.sections.length],
    ["why", "Why it matters", whyMatters.trim()],
    ["commands", "Commands", props.reproduce],
  ] as const).filter(([, , there]) => there).map(([id, label]) => ({ id, label }));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="prose-console">
        <p className="microlabel">evidence / {props.bucket || "claim"}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {brief?.title ?? props.title}
        </h1>
        {brief && <p className="text-base leading-relaxed text-foreground" data-role="says">{brief.says}</p>}
        {!brief && props.lede && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {inline(props.lede)}
          </p>
        )}
      </header>

      {brief && <ClaimBriefPanel brief={brief} />}

      <Contents items={contents} />

      {chart && (
        <Anchor id="chart">
          <Panel>
            <PanelHead title="the result as a chart" />
            <div className="p-4">
              <BarRows chart={chart} />
              <p className="mb-0 mt-2 break-all text-xs text-muted-foreground">
                Drawn from <a href={blobUrl(chart.file)} className="underline underline-offset-2">{chart.file}</a>
              </p>
            </div>
          </Panel>
        </Anchor>
      )}

      {pending && <HonestBanner kind="validation_pending" />}

      {props.slug === "mcp-live-demo" && (
        <p role="note" className="m-0 border border-border bg-card px-3 py-2 text-sm leading-relaxed text-muted-foreground">
          The MCP server described here ships with the private engine. It is not in the public repository, so
          the setup steps do not run on a public clone.
        </p>
      )}

      {!brief && props.strongestReceipt.label && (
        <Panel>
          <PanelHead title="strongest single receipt" />
          <div className="flex items-baseline gap-1 p-4 text-sm leading-relaxed text-foreground">
            <span>{inline(props.strongestReceipt.label)}</span>
            {heroChip && <ReceiptChip {...heroChip} />}
          </div>
        </Panel>
      )}

      {/* On a fresh clone props.claim is the index teaser, never fabricated prose. */}
      <Section id="claim" title={brief ? "the claim, as its document words it" : "the claim"} md={claimText} />

      <Section id="how" title="how it works" md={props.howItWorks} />

      {tableRows.length > 0 && (
        <Anchor id="files"><Panel>
          <PanelHead
            title={
              receiptRows.length > 0
                ? "receipts"
                : citedRows.length > 0
                  ? "cited artifacts"
                  : "receipt: see evidence page source"
            }
          />
          <ReceiptTable rows={tableRows} />
        </Panel></Anchor>
      )}

      {props.figures.map((f, i) => (
        <FigureWithSource
          key={i}
          src={f.src}
          alt={f.alt}
          size={pngSize(f.src)}
          caption={f.caption || undefined}
        />
      ))}

      {rest.sections.length > 0 && (
        <Anchor id="details"><Panel>
          <PanelHead title="details and tables from the document" />
          <div className="divide-y divide-border">
            {rest.sections.map((s) => (
              <details key={s.heading} open className="px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground">{inline(s.heading.replace(/ -- /g, ": "))}</summary>
                <Prose md={s.md} />
              </details>
            ))}
          </div>
        </Panel></Anchor>
      )}

      <Section id="why" title="why this matters" md={whyMatters} />

      {leftOut.length ? (
        <Panel>
          <PanelHead title="not shown on this page" />
          <div className="prose-console p-4 text-sm text-muted-foreground">
            <p>These parts of the source document are only on GitHub:</p>
            <ul>
              {leftOut.map((heading) => <li key={heading}>{inline(heading)}</li>)}
            </ul>
            <p>
              <a href={`https://github.com/neeljshah/court-vision/blob/master/docs/evidence/${props.slug}.md`}>
                Read the full document on GitHub
              </a>
            </p>
          </div>
        </Panel>
      ) : null}

      {props.reproduce && (
        <Anchor id="commands"><Panel>
          <PanelHead title="commands I used to produce the result" />
          <div className="p-4">
            <ReproduceBlock
              command={props.reproduce}
              title="commands used"
              note={
                privateCommands
                  ? "Some or all of these commands need the private engine, which is not in the public repository. REPRODUCE.md lists the commands that run on a public clone."
                  : "Rebuilding a result can also need private data that is not in the public repository. The committed JSON files are the recorded results; REPRODUCE.md lists the commands that run on a public clone."
              }
            />
          </div>
        </Panel></Anchor>
      )}

      <HonestBanner kind="no_edge" />
    </div>
  );
}
