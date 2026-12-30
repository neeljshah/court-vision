// ReceiptTable.tsx -- a claim page's "claim -> committed artifact" table, one
// ReceiptChip per row. Server-renderable (the chip is a client island, mounted
// here as a child). Dumb renderer: ClaimPage does the build-time artifact join
// and hands resolved rows in. Tokens only, honest empty state.

import { inline } from "./inline";
import "@/components/depth/rows.css";
import { ReceiptChip, type ReceiptChipProps } from "@/components/showcase/ReceiptChip";

export type ReceiptTableRow = {
  /** The guarantee / claim being backed. */
  label: string;
  /** The receipt value (a number or short proof); optional (2-col tables omit it). */
  value?: string;
  /** Artifact cell text (inline markdown), shown in mono. */
  artifact: string;
  /** Receipt chip for the artifact, when it resolves to a staged JSON. */
  chip?: ReceiptChipProps;
  /** The cell names files that are not in the public repository. */
  isPrivate?: boolean;
};

export function ReceiptTable({ rows }: { rows: ReceiptTableRow[] }) {
  if (rows.length === 0) return null;
  const hasValue = rows.some((r) => r.value);
  const hasLabel = rows.some((r) => r.label);

  return (
    <div role="region" aria-label="Receipts, scrolls sideways" tabIndex={0} className="relative overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <table className="rows-stack w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            {hasLabel && <th scope="col" className="microlabel px-3 py-1.5">claim</th>}
            {hasValue && <th scope="col" className="microlabel px-3 py-1.5">result</th>}
            <th scope="col" className="microlabel px-3 py-1.5">file</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-b border-border align-top hover:bg-surface-2"
            >
              {hasLabel && (
                <td className="px-3 py-1.5 leading-relaxed text-foreground">
                  {inline(r.label)}
                </td>
              )}
              {hasValue && (
                <td data-label="result" data-wide className="px-3 py-1.5 font-data tabular-nums text-foreground">
                  {r.value ? inline(r.value) : null}
                </td>
              )}
              <td data-label="file" data-wide className="px-3 py-1.5 font-data text-[11px] leading-relaxed text-faint [overflow-wrap:anywhere]">
                {inline(r.artifact)}
                {r.isPrivate && <span className="ml-1 text-muted-foreground">(private repository)</span>}
                {r.chip && <ReceiptChip {...r.chip} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
