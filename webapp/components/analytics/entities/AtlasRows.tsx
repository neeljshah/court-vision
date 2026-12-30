"use client";
// Client components on purpose: the page then carries each row once as HTML and once as a
// short list of strings. As server markup every row was sent a second time as a full element tree.
import Link from "next/link";

/** NBA team rows show the full name, so their published code (LAL, GSW) is searchable too. */
const searchName = (pack: string, name: string, slug: string) => (pack === "nba_teams" ? `${name} ${slug}` : name).toLowerCase();
const profile = (pack: string, slug: string) => `/analytics/players/${pack}/${slug}`;

/** Each row is [slug, name, ...cells]. */
export function AtlasRows({ pack, rows }: { pack: string; rows: string[][] }) {
  return <tbody>{rows.map(([slug, name, ...cells]) => <tr key={slug} data-name={searchName(pack, name, slug)}>
    <td><Link href={profile(pack, slug)} prefetch={false}>{name}</Link></td>
    {cells.map((cell, index) => <td key={index}>{cell}</td>)}
  </tr>)}</tbody>;
}

/** Each card is [slug, name, note, value, value label, sample, date]. */
export function NoteCards({ pack, cards }: { pack: string; cards: string[][] }) {
  return <div className="pl-marq" role="group" aria-label="Cards with a written note" tabIndex={0}>
    {cards.map(([slug, name, note, value, label, sample, date]) => <Link key={slug} href={profile(pack, slug)} prefetch={false} className="pl-card" data-name={searchName(pack, name, slug)}>
      <b>{name}</b>
      <p>{note}</p>
      {value && <div><strong>{value}</strong> <span>{label}</span></div>}
      <small>{sample}. {date}.</small>
    </Link>)}
  </div>;
}
