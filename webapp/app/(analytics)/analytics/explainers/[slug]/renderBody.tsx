// The light-markdown renderer of an explainer (paragraphs, one bullet block, `code`, **bold**, *italic*).
import type { CSSProperties, ReactNode } from "react";
import { typeset } from "@/lib/analytics/format";

const inlineCode: CSSProperties = {
  fontSize: "0.88em",
  background: "var(--paper-tint)",
  padding: "1px 5px",
  borderRadius: 4,
  color: "var(--ink)",
};
const pStyle: CSSProperties = {
  fontSize: 19,
  lineHeight: 1.62,
  color: "var(--ink-2)",
  marginTop: 22,
};
const ulStyle: CSSProperties = {
  marginTop: 22,
  paddingLeft: 22,
  display: "flex",
  flexDirection: "column",
  gap: 8,
};
const liStyle: CSSProperties = { fontSize: 19, lineHeight: 1.5, color: "var(--ink-2)" };

// Minimal inline-markdown renderer: `code`, **bold**, *italic*. Order matters --
// the double-asterisk alternative is tried before the single one.
function renderInline(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .map((seg, i) => {
      if (!seg) return null;
      if (seg.startsWith("`") && seg.endsWith("`")) {
        return (
          <code key={i} className="mono" style={inlineCode}>
            {seg.slice(1, -1)}
          </code>
        );
      }
      if (seg.startsWith("**") && seg.endsWith("**")) {
        return (
          <strong key={i} style={{ color: "var(--ink)", fontWeight: 600 }}>
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith("*") && seg.endsWith("*")) {
        return <em key={i}>{seg.slice(1, -1)}</em>;
      }
      return <span key={i}>{typeset(seg)}</span>;
    })
    .filter(Boolean);
}

export function renderBody(body: string): ReactNode[] {
  return body.split(/\n\n+/).map((block, i) => {
    const trimmed = block.trim();
    if (/^- /.test(trimmed)) {
      const items = trimmed.split(/\n/).map((l) => l.replace(/^- /, ""));
      return (
        <ul key={i} style={ulStyle}>
          {items.map((it, j) => (
            <li key={j} style={liStyle}>
              {renderInline(it)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} style={pStyle}>
        {renderInline(trimmed)}
      </p>
    );
  });
}
