// SlateAgeBar -- per-sport slate age badge (FD-09).
// Shows "generated Xm ago" derived from PredictEnvelope.generated_at.
// Turns red when age > 30 min (stale-never-green rail).
//
// HONESTY RAILS: stale-never-green -- green ONLY when age <= 30 min;
// red with STALE prefix when age > 30 min; null generatedAt -> "no timestamp"
// (neutral slate, never fabricated fresh). NO $ anywhere.

import { timeAgoIso } from "@/components/p6/Primitives";
import { cn } from "@/lib/utils";
import { isSnapshotMode } from "@/lib/fetchHonest";

const STALE_AFTER_SEC = 30 * 60; // 30 min

function ageSeconds(generatedAt: string): number {
  const t = Date.parse(generatedAt);
  if (Number.isNaN(t)) return Infinity;
  return Math.max(0, (Date.now() - t) / 1000);
}

export function SlateAgeBar({
  generatedAt,
}: {
  generatedAt: string | null | undefined;
}) {
  if (!generatedAt) {
    return (
      <span className="font-data text-[11px] text-faint">
        no timestamp
      </span>
    );
  }

  // A frozen export has one capture date; an age that grows every day says nothing more.
  if (isSnapshotMode) {
    return <span className="font-data text-[11px] text-faint">captured {generatedAt.slice(0, 10)}</span>;
  }

  const ageSec = ageSeconds(generatedAt);
  const isStale = ageSec > STALE_AFTER_SEC;
  const label = timeAgoIso(generatedAt);

  return (
    <span
      className={cn("font-data text-[11px]", isStale ? "text-stale" : "text-faint")}
    >
      {isStale ? `STALE ${label}` : label}
    </span>
  );
}
