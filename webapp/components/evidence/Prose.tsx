// Prose.tsx -- the markdown subset the claim documents use (paragraphs, lists, tables, code,
// quotes, rules), rendered for the site. Split from ClaimPage.tsx; server component.
import { inline } from "./inline";
import "@/components/depth/rows.css";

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

/** The plain text of a table head, for the label a cell carries on a phone. */
const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`]/g, "");

const even = (s: string, mark: RegExp) => (s.match(mark) ?? []).length % 2 === 0;
const whole = (s: string) => even(s, /`/g) && even(s, /\*/g)
  && s.split("(").length === s.split(")").length && s.split("[").length === s.split("]").length;

/** A long paragraph in pieces of a few sentences. The words stay; only the breaks are mine. */
export function pieces(text: string): string[] {
  if (text.length < 500) return [text];
  const out = [""];
  for (const sentence of text.split(/(?<=[.!?]) (?=[A-Z`*"([])/)) {
    const last = out[out.length - 1];
    if (last.length > 280 && whole(last)) out.push(sentence);
    else out[out.length - 1] = last ? `${last} ${sentence}` : sentence;
  }
  if (out.length > 1 && out[out.length - 1].length < 80) out.splice(-2, 2, out.slice(-2).join(" "));
  return out;
}

function MdTable({ rows }: { rows: string[] }) {
  const [head, , ...body] = rows.map(cellsOf);
  return (
    <div role="region" aria-label="Table, scrolls sideways" tabIndex={0} className="relative my-3 !max-w-none overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <table className="rows-stack w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border">{head.map((c, i) => <th key={i} scope="col" className="px-2 py-1.5 font-medium text-foreground">{inline(c)}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i} className="border-b border-border align-top">{r.map((c, j) => <td key={j} data-label={j ? plain(head[j] ?? "") : undefined} data-wide={c.length > 24 || undefined} className="px-2 py-1.5">{inline(c)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const LIST_MARKERS = [/^[-*] /, /^\d{1,2}\. /];

export function Prose({ md }: { md: string }) {
  const blocks = blocksOf(md);
  return (
    <div className="prose-console !max-w-none text-[15px] text-muted-foreground [&>*]:max-w-[76ch] [&_code]:[overflow-wrap:anywhere] [&_pre]:whitespace-pre-wrap">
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
        return pieces(b.replace(/\n/g, " ")).map((p, j) => <p key={`${i}-${j}`}>{inline(p)}</p>);
      })}
    </div>
  );
}
