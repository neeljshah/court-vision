// CommandText -- the text of a command box. A long line folds at the edge of the box and its rest is
// indented, so nothing is cut on a phone. The fold is drawn only: no character is added, so a copied
// line is still the one command it was. Used inside a <pre>. ASCII only.
export function CommandText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <code className="block font-data text-[13px] text-foreground">
      {lines.map((line, i) => (
        <span key={i} className="block whitespace-pre-wrap pl-5 -indent-5 [overflow-wrap:anywhere]">{i < lines.length - 1 ? `${line}\n` : line}</span>
      ))}
    </code>
  );
}
