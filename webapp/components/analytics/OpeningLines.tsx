// OpeningLines.tsx -- the three plain sentences a paper or a finding opens with: what was asked,
// what was found, and the limit. Words only: every figure stays in the page body with its source.
import type { CSSProperties } from "react";

export type Opening = { asked: string; found: string; limit: string };

const dt: CSSProperties = { fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-3)" };
const dd: CSSProperties = { margin: "2px 0 14px", fontSize: 18, lineHeight: 1.55, color: "var(--ink)" };

export function OpeningLines({ asked, found, limit }: Opening) {
  return (
    <dl data-testid="opening-lines" style={{ margin: "20px 0 0", maxWidth: 760 }}>
      <dt style={dt}>What was asked</dt><dd style={dd}>{asked}</dd>
      <dt style={dt}>What was found</dt><dd style={{ ...dd, fontWeight: 600 }}>{found}</dd>
      <dt style={dt}>The limit</dt><dd style={dd}>{limit}</dd>
    </dl>
  );
}
