// claimFiles.server.ts -- what a file cell of a claim page points at: its receipt chip, and whether
// the file or command is in this public repository. Split from ClaimPage.tsx. Server-only (node:fs).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadArtifact, receiptChip, type ReceiptChipProps } from "@/lib/showcase.server";

// Resolve a receipt chip from an artifact cell: find the first .json path token,
// load that staged artifact, and read its honesty header. Missing/unstaged -> an
// honest validation_pending chip. Non-JSON citations (a .py file, "git log") get
// no chip -- they are source, not a measured receipt.
export function chipForArtifact(cell: string | null): ReceiptChipProps | undefined {
  if (!cell) return undefined;
  const m = cell.match(/[\w./\\-]+\.json/);
  if (!m) return undefined;
  const base = (m[0].split(/[/\\]/).pop() ?? "").replace(/\.json$/, "");
  return receiptChip(loadArtifact(base));
}

/** Width and height of a staged PNG, read from its header, so the page keeps its place while it loads. */
export function pngSize(src: string): { width: number; height: number } | undefined {
  const file = join(process.cwd(), "public", src);
  if (!src.endsWith(".png") || !existsSync(file)) return undefined;
  const head = readFileSync(file);
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

// True when a reproduce command names a script or test this repository does not hold (the
// engine behind some claims is private). Reads "x/y.py" paths and "-m x.y" modules.
export function needsPrivateEngine(command: string): boolean {
  const paths = command.match(/[\w./-]+\.py\b/g) ?? [];
  const modules = [...command.matchAll(/-m (scripts\.[\w.]+)/g)].map((m) => `${m[1].replace(/\./g, "/")}.py`);
  return [...paths, ...modules].some((p) => !existsSync(join(process.cwd(), "..", p)));
}

// True when a receipt cell names files and none of them is in this repository.
export function isPrivateArtifact(cell: string): boolean {
  // Repo links were rewritten to GitHub URLs; read them as repo paths again.
  const text = cell.replace(/https:\/\/github\.com\/neeljshah\/court-vision\/(?:blob|tree)\/master\//g, "./");
  const paths = text.match(/[\w.-]+(?:\/[\w.-]+)+\.(?:py|jsonl?|md|csv|parquet|ts|tsx)\b/g) ?? [];
  // The documents also shorten scripts/platformkit/analytics_showcase/x.py to analytics_showcase/x.py.
  const roots = ["", "docs", "docs/evidence", "scripts/platformkit"].map((r) => join(process.cwd(), "..", r));
  return paths.length > 0 && !paths.some((p) => roots.some((r) => existsSync(join(r, p.replace(/^(\.\.\/)+/, "")))));
}
