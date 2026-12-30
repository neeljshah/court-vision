// HomeRecord -- two short blocks side by side: what I withdrew (count from the canonical
// figure set) and what changed in the newest month of CHANGELOG.md.
import Link from "next/link";
import { countWord } from "@/lib/analytics/novelCards";
import { RETRACTED_TOKENS } from "@/lib/figures";
import { githubDoc } from "@/components/shell/nav";
import { plainDay } from "@/components/shell/snapshot.server";
import { loadChanges } from "./homeData.server";

const SHOWN = 5; // newest first; the rest are one click away in the changelog
const H2 = "m-0 scroll-mt-20 text-lg font-semibold text-foreground";
const A = "inline-flex min-h-[44px] items-center text-foreground underline underline-offset-2";

export function HomeRecord() {
  const changes = loadChanges();
  const month = changes.length
    ? new Date(`${changes[0].date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    : null;
  return (
    <div className="mt-10 grid gap-8 text-sm leading-relaxed text-muted-foreground md:grid-cols-2">
      <section aria-labelledby="withdrew-h" data-testid="withdrew">
        <h2 id="withdrew-h" className={H2}>What I got wrong and withdrew</h2>
        <p className="m-0 mt-2">
          I withdrew {countWord(RETRACTED_TOKENS.length).toLowerCase()} headline figures after my own audits. The causes include a
          grader that never read the model, and fourth-quarter data that leaked into an earlier forecast.
          The record gives each figure, why it failed and what I say instead.
        </p>
        <Link href="/evidence/retractions/" className={A}>Read what I withdrew</Link>
      </section>
      {month ? (
        <section aria-labelledby="changed-h" data-testid="changed">
          <h2 id="changed-h" className={H2}>What changed in {month}</h2>
          <ul className="m-0 mt-2 grid list-none gap-2 p-0">
            {changes.slice(0, SHOWN).map((c) => (
              <li key={`${c.date}${c.title}`}>
                <span className="font-data text-xs">{plainDay(c.date)}</span>{" "}
                <b className="text-foreground">{c.title}.</b> {c.text}
              </li>
            ))}
          </ul>
          <a href={githubDoc("CHANGELOG.md")} className={A}>{changes.length > SHOWN ? `${changes.length - SHOWN} more in the changelog` : "Full changelog"}</a>
        </section>
      ) : null}
    </div>
  );
}
