// HomePlayers -- twenty seconds of one match: where each club dot went on the drawn pitch, and how
// often each named player was on the map. Every value is read from the public sample CSV, the match
// name from the title of the public drawn frame.
import { basePath } from "@/lib/seo/meta";
import { loadTrails, matchTitle } from "./sampleTrails.server";

// Club colours by a semantic token that reads on both themes; the shirt number and key carry the club too.
const INK: Record<string, string> = { "Manchester City": "hsl(var(--info))", "Manchester United": "hsl(var(--danger))" };
const ink = (team: string) => INK[team] ?? "hsl(var(--muted-foreground))";
const LINE = { fill: "none", stroke: "hsl(var(--muted-foreground))", strokeWidth: 0.2, opacity: 0.7 };

/** The right half of a 105 by 68 m pitch, metres from the centre spot. */
function HalfPitch() {
  return (
    <g {...LINE}>
      <rect x={0} y={-34} width={52.5} height={68} />
      <path d="M0 -9.15 A9.15 9.15 0 0 1 0 9.15" />
      <rect x={36} y={-20.16} width={16.5} height={40.32} />
      <rect x={47} y={-9.16} width={5.5} height={18.32} />
      <path d="M36 -7.31 A9.15 9.15 0 0 0 36 7.31" />
      <circle cx={41.5} cy={0} r={0.2} />
    </g>
  );
}

export function HomePlayers() {
  const t = loadTrails();
  const teams = [...new Set(t.players.map((p) => p.team))].sort();
  return (
    <section aria-labelledby="players-h" className="mt-10" data-testid="home-players">
      <h2 id="players-h" className="scroll-mt-20 text-lg font-semibold text-foreground">Twenty seconds of players on the map</h2>
      <p className="m-0 mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        From {matchTitle()}. {t.players.length} players carry a name in this stretch. A name comes
        from the shirt number I read and the public team sheet, and was not checked separately.
      </p>
      <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <svg viewBox="-1.5 -35.5 55.5 71" role="img" className="h-auto w-full max-w-[400px] border border-border bg-surface-2"
          aria-label={`Half a pitch with the paths of the tracked players over the sample. ${t.players.length} named players are marked with shirt numbers at the last place I saw them.`}>
          <HalfPitch />
          {t.paths.map((p, i) => (
            <polyline key={i} points={p.points.map((q) => q.join(",")).join(" ")} fill="none" stroke={ink(p.team)} strokeWidth={0.4} strokeLinejoin="round" opacity={0.55} />
          ))}
          {t.players.map((p) => (
            <g key={p.name}>
              <circle cx={p.last[0]} cy={p.last[1]} r={1.6} fill={ink(p.team)} stroke="hsl(var(--background))" strokeWidth={0.25} />
              <text x={p.last[0]} y={p.last[1] + 0.75} fontSize={2.1} fontWeight={700} textAnchor="middle" fill="hsl(var(--background))">{p.shirt}</text>
            </g>
          ))}
        </svg>
        <div className="grid content-start gap-5 sm:grid-cols-2">
          {teams.map((team) => (
            <div key={team}>
              <h3 className="m-0 flex items-center gap-2 text-sm font-semibold text-foreground">
                <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: ink(team) }} />{team}
              </h3>
              <ul className="m-0 mt-2 grid list-none gap-2 p-0 text-sm">
                {t.players.filter((p) => p.team === team).map((p) => (
                  <li key={p.name}>
                    <span className="flex justify-between gap-2 text-foreground">
                      <span><span className="font-data">{p.shirt}</span> {p.name}</span>
                      <span className="font-data text-xs text-muted-foreground">{p.moments} of {t.moments}</span>
                    </span>
                    <span aria-hidden className="mt-1 block h-1.5 bg-surface-3">
                      <span className="block h-full" style={{ width: `${(100 * p.moments) / t.moments}%`, background: ink(team) }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="m-0 text-xs leading-relaxed text-muted-foreground sm:col-span-2">
            Lines: every club dot, broken where I lost it. Numbered dots: the last place I saw each named player. Bars: in how many of the{" "}
            {t.moments} moments (five a second) he was on the map. Of {t.clubDots.toLocaleString("en-US")} club dots, {t.namedDots.toLocaleString("en-US")} carry
            a name. One short stretch of one match that I also used for tuning. How far a dot is from the player&apos;s
            true spot is not measured, so do not read speed or distance from it. The ball and the officials are left out.{" "}
            <a href={`${basePath()}/soccer-tracking/sample_output.csv`} className="text-foreground underline underline-offset-2">Download the sample file</a>
          </p>
        </div>
      </div>
    </section>
  );
}
