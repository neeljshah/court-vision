// app/(terminal)/changelog/page.tsx -- /changelog/: CHANGELOG.md as a page (lib/docsPages.server
// reads it at build time). Entries since the public repository took its present form are open; the
// older private development notes are folded, because their figures are not current. Notes that mention
// returns or a withdrawn figure are counted, not printed (HELD_BACK). ASCII only.
import Link from "next/link";
import type { Metadata } from "next";
import { githubDoc } from "@/components/shell/nav";
import { Inline, Markdown } from "@/components/docs_pages/Markdown";
import { loadChangelog, splitReleases, type Release } from "@/lib/docsPages.server";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/changelog/", {
  title: "What changed, release by release",
  description: "The change notes in the order of the file, most recent work on top: what was added, corrected or withdrawn. Older notes are kept as a record.",
});

const A = "text-foreground underline underline-offset-2";
const P = "m-0 mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground";
const heldText = (n: number) => `${n} ${n === 1 ? "note that mentions" : "notes that mention"} returns or a withdrawn figure ${n === 1 ? "is" : "are"} left out`;

const nameOf = (r: Release) => (r.version === "Unreleased" ? "Since the last release" : r.version === "Untagged" ? "No version number" : `Version ${r.version}`);

function Heading({ r }: { r: Release }) {
  return (
    <>
      <span className="font-data text-xs text-muted-foreground">{[nameOf(r), r.date].filter(Boolean).join(", ")}</span>
      <span className="block text-base font-semibold text-foreground"><Inline text={r.title || "Changes not yet in a numbered release"} /></span>
    </>
  );
}

function Body({ r }: { r: Release }) {
  return (
    <div className="mt-4 flex max-w-3xl flex-col gap-5">
      {r.lead.length ? <Markdown blocks={r.lead} /> : null}
      {r.sections.map((s, i) => (
        <div key={i}>
          <h3 className="m-0 mb-2 text-sm font-semibold text-foreground [overflow-wrap:anywhere]"><Inline text={s.title} /></h3>
          <Markdown blocks={s.blocks} />
          {s.held ? <p className="m-0 mt-2 text-xs text-muted-foreground" data-testid="held">{heldText(s.held)} here. The <Link href="/evidence/retractions/" prefetch={false} className={A}>retraction record</Link> gives the reasons for the withdrawals.</p> : null}
        </div>
      ))}
      {r.url ? <p className="m-0 text-sm"><a href={r.url} className={A}>This release on GitHub</a></p> : null}
    </div>
  );
}

export default function ChangelogPage() {
  const { releases } = loadChangelog();
  const [open, older] = splitReleases(releases);
  const most = Math.max(...releases.map((r) => r.entries));
  const total = releases.reduce((a, r) => a + r.entries, 0);
  const held = releases.reduce((a, r) => a + r.held, 0);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">What changed</h1>
        <p className={P}>
          The change notes in the order of the file, most recent work on top, corrections included. The older notes are a record of what I believed at the time. Some of their
          headline figures did not survive my own audits and were withdrawn.
        </p>
        <p className={P} data-testid="held-total">
          {heldText(held)} of this page, and counted where they stood. The file&apos;s opening note, which lists withdrawn figures, is left
          out too and is not in that count. Read them all in <a href={githubDoc("CHANGELOG.md")} className={A}>CHANGELOG.md</a>; the reasons are on
          the <Link href="/evidence/retractions/" prefetch={false} className={A}>retraction record</Link>.
        </p>
      </header>

      <nav aria-labelledby="releases-h" className="border border-border bg-card p-3 sm:p-4">
        <h2 id="releases-h" className="m-0 text-sm font-semibold text-foreground">{releases.length} sets of changes, {total} entries</h2>
        <ol className="m-0 mt-3 grid list-none gap-1 p-0">
          {releases.map((r) => (
            <li key={r.id}>
              <a href={`#${r.id}`} className="grid min-h-[36px] grid-cols-[1fr_auto] items-center gap-x-3 text-sm text-foreground underline-offset-2 hover:underline sm:grid-cols-[17rem_1fr_2.5rem]">
                <span className="col-start-1 row-start-1">{nameOf(r)}<span className="block font-data text-xs text-muted-foreground">{r.date || "newest"}{older.includes(r) ? ", folded" : ""}</span></span>
                <span aria-hidden="true" className="col-span-2 col-start-1 row-start-2 h-2 bg-surface-2 sm:col-span-1 sm:col-start-2 sm:row-start-1"><span className="block h-2 bg-muted-foreground" style={{ width: `${((r.entries / most) * 100).toFixed(1)}%` }} /></span>
                <span className="col-start-2 row-start-1 text-right font-data text-xs tabular sm:col-start-3 text-muted-foreground"><span className="sr-only">entries: </span>{r.entries}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="m-0 mt-3 text-xs leading-relaxed text-muted-foreground">Bars count the entries written for each release. They say nothing about how large or how good a change was.</p>
      </nav>

      {open.map((r) => (
        <section key={r.id} aria-labelledby={r.id} className="border-t border-border pt-6">
          <h2 id={r.id} className="m-0 scroll-mt-20"><Heading r={r} /></h2>
          <Body r={r} />
        </section>
      ))}

      {older.length ? (
        <section aria-labelledby="older" className="border-t border-border pt-6">
          <h2 id="older" className="m-0 scroll-mt-20 text-lg font-semibold text-foreground">Older development notes</h2>
          <p className={P}>
            These describe private development before the public repository took its present form. Test counts, model scores and
            &quot;shipped&quot; labels are readings from that time. Most have no public file behind them, and none describes the system today.
          </p>
          <div className="mt-4 grid gap-2">
            {older.map((r) => (
              <details key={r.id} id={r.id} className="scroll-mt-20 border border-border bg-card p-3 sm:p-4">
                <summary className="min-h-[44px] cursor-pointer"><span className="inline-block max-w-[92%] align-top"><Heading r={r} /></span></summary>
                <Body r={r} />
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
