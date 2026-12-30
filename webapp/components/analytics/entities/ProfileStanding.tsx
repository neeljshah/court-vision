// Where one profile sits in its published table: the spread chart with this profile marked,
// and the profiles next to it in that order, each with its sample. Server component, no client JS.
import Link from "next/link";
import { SpreadChart } from "./PackGuide";
import { neighbors, sampleLine, type Guide, type GuideEntry } from "./packGuides";

type Props = { pack: string; slug: string; name: string; guide: Guide | null; profiles: Array<{ slug: string; entry: GuideEntry }>; nameFor: (entry: Pick<GuideEntry, "entity" | "key_numbers">) => string };

export function ProfileStanding({ pack, slug, name, guide, profiles, nameFor }: Props) {
  const spread = guide?.spread, rows = spread ? neighbors(profiles, spread.key, slug) : [];
  const own = rows.find((row) => row.slug === slug);
  if (!spread || !own) return null;
  const scale = spread.scale || 1, show = (value: number) => (value * scale).toFixed(spread.digits);
  // A sample that reads the same in every row is said once under the table, not repeated in a column.
  const samples = rows.map((row) => sampleLine(pack, row.entry)), shared = samples.every((s) => s === samples[0]);
  return <section aria-labelledby="standing-h" className="pl-standing">
    <h2 id="standing-h" className="serif">Where {name} sits in the table</h2>
    <SpreadChart spread={{ ...spread, marked: { name, value: own.value * scale } }} />
    <p id="standing-note">The {rows.length} profiles around {name} in that order, highest first. Equal values share a rank. Values are not adjusted for opponents or sample size, so neighbors are not equals.</p>
    <div className="pl-tblwrap" role="region" tabIndex={0} aria-label={`Profiles around ${name} table (scrolls sideways)`} data-scroll-region><table className="pl-tbl" aria-describedby="standing-note">
      <thead><tr><th scope="col">Profile</th><th scope="col">Rank of {spread.values.length}</th><th scope="col">{spread.axis}</th>{!shared && <th scope="col">Sample</th>}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={row.slug} aria-current={row === own ? "true" : undefined}>
        <td>{row === own ? <strong>{name}</strong> : <Link href={`/analytics/players/${pack}/${row.slug}`} prefetch={false}>{nameFor(row.entry)}</Link>}</td>
        <td>{row.rank}</td><td>{show(row.value)}</td>{!shared && <td>{samples[i]}</td>}
      </tr>)}</tbody>
    </table></div>
    {shared && <p>Sample, the same for every row: {samples[0]}.</p>}
  </section>;
}
