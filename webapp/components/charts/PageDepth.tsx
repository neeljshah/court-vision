// PageDepth.tsx -- the small parts the forecast-quality pages share below their short answer: a
// contents list, a section, a fold, and a plain table that stacks into labelled lines on a phone.
import type { ReactNode } from "react";
import "./page-answer.css";
import "./row-chart.css";

export function PageContents({ items }: { items: ReadonlyArray<readonly [id: string, label: string]> }) {
  return <nav className="an-toc" aria-label="On this page">{items.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>;
}

export function Depth({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="depth" aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>;
}

/** Reference material behind one summary line. Nothing in it is hidden for good: a click opens it. */
export function Fold({ summary, open, children }: { summary: ReactNode; open?: boolean; children: ReactNode }) {
  return <details className="fold" open={open}><summary>{summary}</summary>{children}</details>;
}

export function PlainTable({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) {
  return <div className="pt"><h3>{title}</h3>
    <table className="pa-table" role="table" aria-label={title}>
      <thead><tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody role="rowgroup">{rows.map((row) => <tr key={row.join("|")} role="row">
        {row.map((cell, index) => index ? <td key={head[index]} role="cell" data-label={head[index]}>{cell}</td> : <th key={head[0]} scope="row" role="rowheader">{cell}</th>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
