// Markdown.tsx -- renders the blocks of lib/docsPages.server with the evidence kit's inline
// markdown (bold, code, links, emphasis) plus _underscore_ emphasis and struck-out text, which the changelog uses for
// withdrawn lines. Long file paths break instead of widening a phone screen. Server component.
import type { ReactNode } from "react";
import { inline } from "@/components/evidence/inline";
import type { Block, ListItem } from "@/lib/docsPages.server";

export function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = text.replace(/(^|[\s(])_([^_\s][^_`]*)_(?=[\s).,;:]|$)/g, "$1*$2*").split(/~~(.+?)~~/).map((t, i) => (i % 2 ? <s key={i}>{inline(t)}</s> : <span key={i}>{inline(t)}</span>));
  return <>{parts}</>;
}

function Items({ items, ordered = false }: { items: ListItem[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={`m-0 space-y-2 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((it, i) => (
        <li key={i}>
          <Inline text={it.text} />
          {it.children.length ? <div className="mt-1"><Items items={it.children} /></div> : null}
        </li>
      ))}
    </List>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case "code":
      return <pre tabIndex={0} aria-label="Command" className="m-0 overflow-x-auto border border-border bg-card px-3 py-2.5"><code className="font-data text-[13px] text-foreground">{b.text}</code></pre>;
    case "quote":
      return <blockquote className="m-0 border-l-2 border-border pl-3"><Inline text={b.text} /></blockquote>;
    case "list":
      return <Items items={b.items} ordered={b.ordered} />;
    case "table":
      return (
        <div role="region" aria-label="Table, scrolls sideways" tabIndex={0} className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead><tr className="border-b border-border">{b.head.map((c, i) => <th key={i} scope="col" className="px-2 py-1.5 font-medium text-foreground"><Inline text={c} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i} className="border-b border-border align-top">{r.map((c, j) => <td key={j} className="px-2 py-1.5"><Inline text={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    default:
      return <p className="m-0"><Inline text={b.text} /></p>;
  }
}

export function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere] [&_:not(pre)>code]:font-data [&_:not(pre)>code]:text-[0.92em] [&_a]:text-foreground [&_strong]:text-foreground">
      {blocks.map((b, i) => <BlockView key={i} b={b} />)}
    </div>
  );
}
