// app/(terminal)/faq/page.tsx -- /faq/: docs/FAQ.md as a page (lib/docsPages.server reads it at
// build time), with a list of the questions on top and the three pregame results drawn beside the
// questions about results. The answers live in the document; edit them there. ASCII only.
import Link from "next/link";
import type { Metadata } from "next";
import { githubDoc } from "@/components/shell/nav";
import { IntervalRows } from "@/components/docs_pages/IntervalRows";
import { Markdown } from "@/components/docs_pages/Markdown";
import { pregameRows } from "@/components/docs_pages/figures.server";
import { loadFaq } from "@/lib/docsPages.server";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/faq/", {
  title: "Questions a reviewer asks",
  description: "Short answers on the work, the results, how to check them, football tracking and what comes next, each with the file behind it.",
});

const A = "text-foreground underline underline-offset-2";
const JUMP = "inline-flex min-h-[32px] items-center text-foreground underline-offset-2 hover:underline";

export default function FaqPage() {
  const faq = loadFaq();
  const chart = pregameRows();
  const crossing = chart.rows.filter((r) => r.lo <= 0 && r.hi >= 0).length;
  // The chart sits with the part that answers what "matches the close" means.
  const chartAt = faq.groups.findIndex((g) => /results/i.test(g.title));
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{faq.title}</h1>
        <div className="mt-2 max-w-3xl"><Markdown blocks={faq.lead} /></div>
        <p className="mt-2 text-sm text-muted-foreground">
          To check a number yourself, go to <Link href="/verify/" prefetch={false} className={A}>the public check</Link>. The source of
          this page is <a href={githubDoc("docs/FAQ.md")} className={A}>docs/FAQ.md</a>.
        </p>
      </header>

      <nav aria-label="Questions on this page" className="grid gap-x-8 gap-y-5 border border-border bg-card p-4 sm:grid-cols-2">
        {faq.groups.map((g) => (
          <div key={g.id}>
            <a href={`#${g.id}`} className="microlabel">{g.title}</a>
            <ol className="m-0 mt-1 list-none p-0 text-sm">
              {g.questions.map((q) => (
                <li key={q.id}><a href={`#${q.id}`} className={JUMP}><span className="mr-2 w-5 shrink-0 self-start pt-1.5 text-right font-data text-xs text-muted-foreground">{q.n}</span><span className="py-1">{q.question}</span></a></li>
              ))}
            </ol>
          </div>
        ))}
      </nav>

      {faq.groups.map((g, i) => (
        <section key={g.id} aria-labelledby={g.id} className="flex flex-col gap-6">
          <h2 id={g.id} className="m-0 scroll-mt-20 border-b border-border pb-2 text-lg font-semibold text-foreground">{g.title}</h2>
          {i === chartAt ? (
            <IntervalRows
              title={`None of the ${chart.rows.length} pregame models scored better than the closing price`}
              rows={chart.rows}
              unit="my Brier score minus the closing price's"
              caption={`Dot: the difference. Bar: its 95% interval. Before the game only, as of ${chart.asOf}. ${crossing} of the ${chart.rows.length} bars includes zero: there the sample is too small to tell. The soccer row has a known fault, described on the check page.`}
            />
          ) : null}
          {g.questions.map((q) => (
            <article key={q.id} aria-labelledby={q.id} className="max-w-3xl">
              <h3 id={q.id} className="m-0 mb-2 scroll-mt-20 text-base font-semibold text-foreground">
                <span className="mr-2 font-data text-sm text-muted-foreground">{q.n}</span>{q.question}
              </h3>
              <Markdown blocks={q.blocks} />
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
