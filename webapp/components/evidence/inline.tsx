// inline.tsx -- the inline markdown the evidence docs use (bold, code, link, emphasis), shared by
// the claim prose, the receipt table and the figure captions. Bold, emphasis and link text are
// rendered again, so a link inside an emphasised sentence is still a link.
import type { ReactNode } from "react";

// ponytail: a small markdown-ish renderer, NOT a full parser. Ceiling: nested lists, tables and
// headings are not handled; add a real renderer only if the evidence prose grows those.
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  // bold, then code, then link, then single-asterisk emphasis (bold matched
  // first so ** never falls through to *). em is [^*\n] so it never spans **.
  const re =
    /\*\*(.+?)\*\*|`([^`]+?)`|\[([^\]]+?)\]\(([^)]+?)\)|\*([^*\n]+?)\*/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(<strong key={k++}>{inline(m[1])}</strong>);
    else if (m[2] != null) out.push(<code key={k++}>{m[2]}</code>);
    else if (m[3] != null)
      out.push(
        <a key={k++} href={m[4]} className="underline underline-offset-2">
          {inline(m[3])}
        </a>
      );
    else out.push(<em key={k++}>{inline(m[5])}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
