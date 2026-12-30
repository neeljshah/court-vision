// ClaimPage.tsx -- one evidence claim, rendered from parsed markdown + the staged
// artifact index (props built by lib/evidence.server buildClaimPage). Opens with the
// brief (lib/claimBrief.server): the claim in one sentence, its number, sample, interval
// and file, and the command that prints it. Then the document's own words, the Receipts
// table (artifact chips resolved at build time), the figures, the remaining sections of
// the document (folded) and its reproduce block. Server component; the only client islands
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
import { ADDRESSED_TO_HIRERS, claimBrief, restOfDocument } from "@/lib/claimBrief.server";
import { ClaimBriefPanel } from "./ClaimBriefPanel";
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

// True when a receipt cell names files and none of them is in this repository.
function isPrivateArtifact(cell: string): boolean {
  // Repo links were rewritten to GitHub URLs; read them as repo paths again.
  const text = cell.replace(/https:\/\/github\.com\/neeljshah\/court-vision\/(?:blob|tree)\/master\//g, "./");
  const paths = text.match(/[\w.-]+(?:\/[\w.-]+)+\.(?:py|jsonl?|md|csv|parquet|ts|tsx)\b/g) ?? [];
  const roots = [join(process.cwd(), ".."), join(process.cwd(), "..", "docs"), join(process.cwd(), "..", "docs", "evidence")];
  return paths.length > 0 && !paths.some((p) => roots.some((r) => existsSync(join(r, p.replace(/^(\.\.\/)+/, "")))));
}

// A markdown horizontal rule: a block of only --- / *** / ___ (>=3).
const isHr = (b: string) => /^([-*_])\1{2,}$/.test(b.trim());

/** Blank-line blocks; a fenced code block stays one block, blank lines included. */
function blocksOf(md: string): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  let fenced = false;
  const flush = () => { if (cur.some((l) => l.trim())) out.push(cur.join("\n").replace(/^\n+|\s+$/g, "")); cur = []; };
  for (const line of md.split("\n")) {
    const fence = /^\s*```/.test(line);
    if (fence && !fenced) { flush(); fenced = true; cur.push(line); continue; }
    if (fence) { cur.push(line); fenced = false; flush(); continue; }
    if (!fenced && !line.trim()) { flush(); continue; }
    cur.push(line);
  }
  flush();
  while (out.length && isHr(out[out.length - 1])) out.pop(); // the rule that only separated two sections
  return out;
}

const cellsOf = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

function MdTable({ rows }: { rows: string[] }) {
  const [head, , ...body] = rows.map(cellsOf);
  return (
    <div role="region" aria-label="Table, scrolls sideways" tabIndex={0} className="my-3 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border">{head.map((c, i) => <th key={i} scope="col" className="px-2 py-1.5 font-medium text-foreground">{inline(c)}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i} className="border-b border-border align-top">{r.map((c, j) => <td key={j} className="px-2 py-1.5">{inline(c)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const LIST_MARKERS = [/^[-*] /, /^\d{1,2}\. /];

function Prose({ md }: { md: string }) {
  const blocks = blocksOf(md);
  return (
    <div className="prose-console text-sm text-muted-foreground">
      {blocks.map((b, i) => {
        if (isHr(b)) return <hr key={i} />;
        if (/^\s*```/.test(b)) {
          return <pre key={i}><code>{b.replace(/^\s*```.*\n?/, "").replace(/\n?\s*```\s*$/, "")}</code></pre>;
        }
        const lines = b.split("\n").map((l) => l.trim());
        if (lines.length > 2 && lines[0].startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[1])) return <MdTable key={i} rows={lines} />;
        if (lines.every((l) => l.startsWith(">"))) {
          return <blockquote key={i} className="border-l-2 border-border pl-3">{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "))}</blockquote>;
        }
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
  const brief = claimBrief(props.slug);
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
      <Section title={brief ? "the claim, as its document words it" : "the claim"} md={[lede, claim].filter(Boolean).join("\n\n")} />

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

      {rest.sections.length > 0 && (
        <Panel>
          <PanelHead title="details and tables from the document" />
          <div className="divide-y divide-border">
            {rest.sections.map((s) => (
              <details key={s.heading} className="px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground">{inline(s.heading.replace(/ -- /g, ": "))}</summary>
                <Prose md={s.md} />
              </details>
            ))}
          </div>
        </Panel>
      )}

      <Section title="why this matters" md={whyMatters} />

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
        <Panel>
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
        </Panel>
      )}

      <HonestBanner kind="no_edge" />
    </div>
  );
}
