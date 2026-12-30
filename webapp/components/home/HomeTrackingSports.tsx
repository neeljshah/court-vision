// HomeTrackingSports -- where each sport's tracking stands, in words (no figures: the tracking
// pages carry them). Plain <a>: the tracking pages are static HTML in public/, outside the router.
import { basePath } from "@/lib/seo/meta";

const A = "text-foreground underline underline-offset-2";
const ROWS: { sport: string; state: string; text: string; links?: [string, string][] }[] = [
  { sport: "Football", state: "Runs on full broadcasts", text: "Players, teams, shirt numbers, names and the ball, on the map in some wide shots only.", links: [["/soccer-tracking/players/", "Every named player"], ["/soccer-tracking/matches/", "Each broadcast"], ["/soccer-tracking/details/", "The numbers in depth"]] },
  { sport: "Basketball", state: "In development", text: "Separate parts, tried on short clips and still frames. No full-game result.", links: [["/tracking/basketball/", "Every check so far"]] },
  { sport: "Tennis and baseball", state: "Planned", text: "I have not tried the football method on either sport yet." },
];

export function HomeTrackingSports() {
  return (
    <section aria-labelledby="sports-h" className="mt-10" data-testid="tracking-sports">
      <h2 id="sports-h" className="scroll-mt-20 text-lg font-semibold text-foreground">Tracking, sport by sport</h2>
      <ul className="m-0 mt-2 grid list-none gap-3 p-0 text-sm leading-relaxed text-muted-foreground md:grid-cols-3">
        {ROWS.map((r) => (
          <li key={r.sport} className="border border-border bg-card p-3">
            <h3 className="m-0 text-base font-semibold text-foreground">{r.sport}</h3>
            <p className="m-0 text-foreground">{r.state}</p>
            <p className="m-0 mt-1">{r.text}</p>
            {r.links ? <p className="m-0 mt-2 flex flex-wrap gap-x-3 gap-y-1">{r.links.map(([href, label]) => <a key={href} href={`${basePath()}${href}`} className={A}>{label}</a>)}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
