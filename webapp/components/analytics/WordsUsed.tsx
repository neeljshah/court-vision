// WordsUsed.tsx -- a closed list of the glossary terms a page uses. Native details/summary, so it
// opens by tap, click or keyboard with no script.
import { termsIn } from "./terms";

export function WordsUsed({ text }: { text: string }) {
  const terms = termsIn(text);
  if (!terms.length) return null;
  return (
    <details style={{ margin: "4px 0 20px", maxWidth: 760, fontSize: 15, lineHeight: 1.6, color: "var(--ink-2)" }}>
      <summary style={{ cursor: "pointer", padding: "10px 0" }}>Words used on this page ({terms.length})</summary>
      <dl style={{ margin: 0 }}>
        {terms.map((t) => <div key={t.term} style={{ borderTop: "1px solid var(--rule)", padding: "8px 0" }}><dt style={{ fontWeight: 600, color: "var(--ink)" }}>{t.term}</dt><dd style={{ margin: 0 }}>{t.text}</dd></div>)}
      </dl>
    </details>
  );
}
