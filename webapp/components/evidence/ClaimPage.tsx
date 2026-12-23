// ClaimPage.tsx -- one evidence claim, rendered from parsed markdown + the staged
// artifact index (props built by lib/evidence.server buildClaimPage). Composes:
// bucket + title + lede, the strongest-receipt chip, the claim / how-it-works /
// why-matters prose, the Receipts table (artifact chips resolved at build time),
// the figures, and the reproduce block. Server component; the only client islands
// are the ReceiptChip and ReproduceBlock it mounts.
//
// Honesty: status VALIDATION_PENDING (md absent on this clone) renders the amber
// pending banner and the index teaser instead of fabricated prose. Every cited
// JSON gets a real receipt chip (as_of/verdict/verified) or an honest pending chip
// when it was not staged. No dollar-edge language is introduced here.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { HonestBanner } from "@/components/showcase/HonestBanner";
import { ReproduceBlock } from "@/components/showcase/ReproduceBlock";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import {
  loadArtifact,
  receiptChip,
  type ReceiptChipProps,
} from "@/lib/showcase.server";
import type { ClaimPageProps } from "@/lib/evidence.server";
import { ReceiptTable, type ReceiptTableRow } from "./ReceiptTable";
import { FigureWithSource } from "./FigureWithSource";
import { inline } from "./inline";

// Resolve a receipt chip from an artifact cell: find the first .json path token,
// load that staged artifact, and read its honesty header. Missing/unstaged -> an
// honest validation_pending chip. Non-JSON citations (a .py file, "git log") get
// no chip -- they are source, not a measured receipt.
function chipForArtifact(cell: string | null): ReceiptChipProps | undefined {
  if (!cell) return undefined;
  const m = cell.match(/[\w./\\-]+\.json/);
  if (!m) return undefined;
  const base = (m[0].split(/[/\\]/).pop() ?? "").replace(/\.json$/, "");
  return receiptChip(loadArtifact(base));
}

// Public origin blob base -- for the honest "see evidence page source" fallback
// chip when a claim resolves no staged JSON receipt. (Matches RetractionCard.)
const REPO_BLOB = "https://github.com/neeljshah/court-vision/blob/master/";

// True when a reproduce command names a script or test this repository does not hold (the
// engine behind some claims is private). Reads "x/y.py" paths and "-m x.y" modules.
function needsPrivateEngine(command: string): boolean {
  const paths = command.match(/[\w./-]+\.py\b/g) ?? [];
  const modules = [...command.matchAll(/-m (scripts\.[\w.]+)/g)].map((m) => `${m[1].replace(/\./g, "/")}.py`);
  return [...paths, ...modules].some((p) => !existsSync(join(process.cwd(), "..", p)));
}

// A markdown horizontal rule: a block of only --- / *** / ___ (>=3).
const isHr = (b: string) => /^([-*_])\1{2,}$/.test(b.trim());

const LIST_MARKERS = [/^[-*] /, /^\d{1,2}\. /];

function Prose({ md }: { md: string }) {
  const blocks = md
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <div className="prose-console text-sm text-muted-foreground">
      {blocks.map((b, i) => {
        if (isHr(b)) return <hr key={i} />;
        const lines = b.split("\n").map((l) => l.trim());
        if (lines.length === 1 && /^#{3,4} /.test(b)) return <h3 key={i}>{inline(b.replace(/^#+ /, ""))}</h3>;
        const marker = LIST_MARKERS.find((m) => m.test(lines[0]));
        if (marker) {
          // A line without a marker continues the item above it (the docs wrap long items).
          const items = lines.reduce<string[]>((out, l) => {
            if (marker.test(l)) out.push(l.replace(marker, ""));
            else out[out.length - 1] += ` ${l}`;
            return out;
          }, []);
          const body = items.map((it, j) => <li key={j}>{inline(it)}</li>);
          return marker === LIST_MARKERS[1]
            ? <ol key={i} className="list-decimal">{body}</ol>
            : <ul key={i} className="list-disc">{body}</ul>;
        }
        return <p key={i}>{inline(b.replace(/\n/g, " "))}</p>;
      })}
    </div>
  );
}

function Section({ title, md }: { title: string; md: string }) {
  if (!md.trim()) return null;
  return (
    <Panel>
      <PanelHead title={title} />
      <div className="p-4">
        <Prose md={md} />
      </div>
    </Panel>
  );
}

export function ClaimPage(props: ClaimPageProps) {
  if (!props.slug) notFound();
  const privateCommands = needsPrivateEngine(props.reproduce ?? "");
  const pending = props.status === "VALIDATION_PENDING";

  const receiptRows: ReceiptTableRow[] = props.receipts.map((r) => ({
    label: r.guarantee,
    value: r.receipt || undefined,
    artifact: r.artifact.trim(),
    chip: chipForArtifact(r.artifact),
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

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="prose-console">
        <p className="microlabel">evidence / {props.bucket || "claim"}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {props.title}
        </h1>
        {props.lede && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {inline(props.lede)}
          </p>
        )}
      </header>

      {pending && <HonestBanner kind="validation_pending" />}

      {props.slug === "mcp-live-demo" && (
        <p role="note" className="m-0 border border-border bg-card px-3 py-2 text-sm leading-relaxed text-muted-foreground">
          The MCP server described here ships with the private engine. It is not in the public repository, so
          the setup steps do not run on a public clone.
        </p>
      )}

      {props.strongestReceipt.label && (
        <Panel>
          <PanelHead title="strongest single receipt" />
          <div className="flex items-baseline gap-1 p-4 text-sm leading-relaxed text-foreground">
            <span>{inline(props.strongestReceipt.label)}</span>
            {heroChip && <ReceiptChip {...heroChip} />}
          </div>
        </Panel>
      )}

      {/* On a fresh clone props.claim is the index teaser, never fabricated prose. */}
      <Section title="the claim" md={props.claim} />

      <Section title="how it works" md={props.howItWorks} />

      {tableRows.length > 0 && (
        <Panel>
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
        </Panel>
      )}

      {props.figures.map((f, i) => (
        <FigureWithSource
          key={i}
          src={f.src}
          alt={f.alt}
          caption={f.caption || undefined}
        />
      ))}

      <Section title="why this matters" md={props.whyMatters} />

      {props.omittedSections?.length ? (
        <Panel>
          <PanelHead title="sections not shown on this page" />
          <div className="prose-console p-4 text-sm text-muted-foreground">
            <p>This page leaves out these sections of the source document:</p>
            <ul>
              {props.omittedSections.map((heading) => <li key={heading}>{inline(heading)}</li>)}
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
        <Panel>
          <PanelHead title="reproduce" />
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
        </Panel>
      )}

      <HonestBanner kind="no_edge" />
    </div>
  );
}
