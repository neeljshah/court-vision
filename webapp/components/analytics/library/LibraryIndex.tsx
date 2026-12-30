"use client";
// Every library entry as one plain list. The explorer above shows twelve at a time and needs JavaScript
// to turn a page. A client component so that the list is sent as short strings, not as a second element tree.
import Link from "next/link";

/** Each item is [href, title, kind, date with its label]. */
export type LibraryIndexGroup = { label: string; items: string[][] };

export function LibraryIndex({ groups }: { groups: LibraryIndexGroup[] }) {
  return <section className="cv-workspace library-index" aria-labelledby="library-index-title"><div className="cv-workspace-inner">
    <h2 id="library-index-title">Every entry on one list</h2>
    <p>{groups.reduce((n, { items }) => n + items.length, 0)} entries by sport, in A to Z order, with the kind of entry and its date. The words before a date say what it marks: the data, the day the file was generated, or publication.</p>
    <div className="library-index-groups">{groups.map(({ label, items }) => <section key={label}>
      <h3>{label} <span>{items.length}</span></h3>
      <ul>{items.map(([href, title, kind, date]) => <li key={href + kind}><Link href={href} prefetch={false}>{title}</Link><small>{kind}, {date}</small></li>)}</ul>
    </section>)}</div>
  </div></section>;
}
