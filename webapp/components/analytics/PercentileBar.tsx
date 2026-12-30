// PercentileBar -- a thin descriptive rank bar under a stat cell (DESIGN: entity
// percentiles). Server component: purely a fill percentage + caption, no
// interactivity, so it ships zero client JS. One neutral accent fill only --
// no good/bad colouring, since "higher" carries no quality judgement here.
export interface PercentileBarProps {
  pct: number; // 0..100, this entity's rank within its pack
  published?: boolean; // The source ranks entries with unverified denominators.
  nRanked?: number; // number of profiles ranked for this specific measurement
  nInPack?: number; // legacy caller support; never used as a measurement denominator
}

export function PercentileBar({ pct, nRanked, published }: PercentileBarProps) {
  const rank = Math.round(pct);
  const caption = nRanked
    ? `Percentile rank ${rank} among ${nRanked} ${published ? "published" : "measured"} profiles`
    : `Percentile rank ${rank}`;
  const end = { fontSize: 12, lineHeight: 1, color: "var(--ink-3)" };
  return (
    <div role="img" aria-label={caption} style={{ marginTop: 6 }}>
      {/* The ends of the scale are printed, so a bar can be read without its caption. */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span aria-hidden="true" style={end}>0</span>
      <div
        style={{
          flex: 1,
          height: 4,
          borderRadius: 2,
          background: "var(--rule)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "var(--accent)",
            borderRadius: 2,
          }}
        />
      </div>
      <span aria-hidden="true" style={end}>100</span>
      </div>
      <div aria-hidden="true" style={{ marginTop: 3, fontSize: 12, color: "var(--ink-3)" }}>
        {caption}
      </div>
    </div>
  );
}

export default PercentileBar;
