// app/(terminal)/verify/page.tsx -- /verify/: the one result a visitor can recompute, what the
// command prints, what each line means and what it does not show. Every number comes from
// components/docs_pages/verify.server.ts (the files the script itself reads). ASCII only.
import Link from "next/link";
import type { Metadata } from "next";
import { githubDoc } from "@/components/shell/nav";
import { ReliabilityBins } from "@/components/charts/ReliabilityBins";
import { ReproduceBlock } from "@/components/showcase/ReproduceBlock";
import { IntervalRows } from "@/components/docs_pages/IntervalRows";
import { Inline } from "@/components/docs_pages/Markdown";
import { CARD, HOLDOUT, SCRIPT, loadVerify } from "@/components/docs_pages/verify.server";
import { pregameRows } from "@/components/docs_pages/figures.server";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/verify/", {
  title: "Check a result yourself",
  description: "One command recomputes my soccer forecast score against the closing price from a public file. What it prints, what each line means, and its limits.",
});

const H2 = "m-0 scroll-mt-20 text-lg font-semibold text-foreground";
const P = "m-0 mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground";
const A = "text-foreground underline underline-offset-2";
const CONTENTS = [["run", "Run it"], ["prints", "What it prints"], ["fault", "The known fault"], ["years", "Year by year"], ["probabilities", "Forecast against outcome"], ["not", "What it cannot check"], ["more", "Other checks"]];
const COMMAND = `git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
python -m pip install "numpy>=1.24"
python -m ${SCRIPT.replace(/\.py$/, "").replace(/\//g, ".")}`;

export default function VerifyPage() {
  const v = loadVerify();
  const others = pregameRows();
  const above = v.years.filter((y) => y.gap > 0).length;
  const clear = v.years.filter((y) => y.lo > 0).length;
  const range = (s: "model" | "market") => {
    const p = v.bins.filter((b) => b.source === s).map((b) => b.p);
    return { lo: Math.min(...p), hi: Math.max(...p) };
  };
  const [m, c] = [range("model"), range("market")];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Check a result yourself</h1>
        <p className={P}>
          One row of my results table can be recomputed by anyone: {v.n.toLocaleString("en-US")} soccer forecasts, over or under 2.5 goals,
          scored against the closing price. The result is against me: my model scored worse than the market. The other {v.others.length} rows
          need private data, and the command says so.
        </p>
        <p className={P}>The row also has a <a href="#fault" className={A}>known fault</a>, so read it as provisional.</p>
        <nav aria-label="On this page" className="mt-4">
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
            {CONTENTS.map(([id, label]) => <li key={id}><a href={`#${id}`} className={`inline-flex min-h-[32px] items-center ${A}`}>{label}</a></li>)}
          </ul>
        </nav>
      </header>

      <section aria-labelledby="run">
        <h2 id="run" className={H2}>Run it</h2>
        <p className={P}>You need Git and Python 3.10 or later. The check itself reads no private file and uses no network. The same command runs on GitHub at every push to master.</p>
        <ReproduceBlock className="mt-3" title="copy into a terminal" command={COMMAND} />
      </section>

      <section aria-labelledby="prints">
        <h2 id="prints" className={H2}>What it prints, and what each line means</h2>
        <p className={P}>Stated figures have four decimals, so two values count as equal when they differ by {v.tolerance.toFixed(5)} or less.</p>
        <div role="region" aria-label="The check, line by line; scrolls sideways" tabIndex={0} className="mt-3 overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">Each line of the public check with its recomputed value, the stated value and its meaning</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="microlabel px-3 py-2">Line</th>
                <th scope="col" className="microlabel px-3 py-2 text-right">Recomputed</th>
                <th scope="col" className="microlabel px-3 py-2 text-right">Stated</th>
                <th scope="col" className="microlabel px-3 py-2">Result</th>
                <th scope="col" className="microlabel px-3 py-2">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {v.rows.map((r) => (
                <tr key={r.label} className="border-b border-border align-top last:border-0" data-testid="check-row">
                  <th scope="row" className="whitespace-nowrap px-3 py-2 font-data font-normal text-foreground">{r.label}</th>
                  <td className="px-3 py-2 text-right font-data tabular text-foreground">{r.printed}</td>
                  <td className="px-3 py-2 text-right font-data tabular text-muted-foreground">{r.stated}</td>
                  <td className={`px-3 py-2 font-data ${r.equal ? "text-foreground" : "text-danger"}`}>{r.equal ? "equal" : "DIFFERENT"}</td>
                  <td className="min-w-[14rem] px-3 py-2 text-muted-foreground">{r.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={P}>The last line should read:</p>
        <pre tabIndex={0} aria-label="Last line of the output" className="m-0 mt-2 overflow-x-auto border border-border bg-card px-3 py-2.5"><code className="font-data text-[13px] text-foreground">{v.summary}</code></pre>
        <p className={P}>
          The scores, the gap and the checksum in this table were computed again from the public file when this page was built. The two interval
          ends are the scorer&apos;s saved output on the <a href={githubDoc(CARD)} className={A}>data card</a>. Stated figures are as of {v.asOf}.
        </p>
      </section>

      <section aria-labelledby="fault" className="border border-border bg-card p-4">
        <h2 id="fault" className={H2}>The known fault in this row</h2>
        <p className={`${P} [&_strong]:text-foreground`}><Inline text={v.fault} /></p>
        <p className={P}>The command scores the forecasts as they were published. It does not make them again, so it cannot find or repair this fault.</p>
      </section>

      <section aria-labelledby="years">
        <h2 id="years" className={H2}>The same file, year by year</h2>
        <p className={P}>One average can hide a good or a bad period. Here the same matches are split by calendar year.</p>
        <div className="mt-3">
          <IntervalRows
            title={`The model scored worse than the close in ${above} of ${v.years.length} calendar years`}
            rows={v.years}
            unit="my Brier score minus the closing price's"
            caption={`${v.n.toLocaleString("en-US")} matches from ${v.first} to ${v.last}; the first and last years are not full, and the last holds only ${v.years[v.years.length - 1].n.toLocaleString("en-US")} matches. Dot: the difference. Bar: its 95% interval, each match counted as one independent case. In ${clear} of ${v.years.length} years the whole bar is above zero. This split was made after the result was known, to describe it, not to test anything, and the known fault above applies to every year.`}
          />
        </div>
      </section>

      <section aria-labelledby="probabilities">
        <h2 id="probabilities" className={H2}>Forecast against outcome</h2>
        <div className="mt-3 grid gap-5 border border-border bg-card p-4 md:grid-cols-[320px_1fr] md:items-center">
          <ReliabilityBins bins={v.bins} width={320} height={320} />
          <div>
            <h3 className="m-0 text-sm font-semibold text-foreground">
              {c.hi - c.lo > m.hi - m.lo ? "The closing price tells matches apart more than my model does" : "My forecasts are spread at least as widely as the closing price"}
            </h3>
            <p className={P}>
              Matches are sorted by forecast and cut into ten equal groups. Across: the average forecast of a group. Up: how often its matches had
              three or more goals. On the dashed diagonal, forecast and outcome agree.
            </p>
            <p className={P}>
              My ten groups run from {m.lo.toFixed(2)} to {m.hi.toFixed(2)}; the closing price&apos;s run from {c.lo.toFixed(2)} to {c.hi.toFixed(2)}.
            </p>
            <p className="m-0 mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-s-model" />my model (solid line)</span>
              <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-s-market" />closing price (dashed line)</span>
            </p>
            <p className="m-0 mt-3 text-xs leading-relaxed text-muted-foreground">
              {v.n.toLocaleString("en-US")} matches; groups as saved on the data card. Each group has a few hundred matches, so small
              distances from the diagonal can be chance.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="not">
        <h2 id="not" className={H2}>What it cannot check</h2>
        <p className={P}>These rows of the results table need private inputs. The command lists them and does not count them as passed.</p>
        <ul className={`${P} list-disc space-y-1 pl-5`}>{v.others.map((o) => <li key={o}>{o}</li>)}</ul>
        <div className="mt-4">
          <IntervalRows
            title="Where the soccer row stands beside the other two pregame results"
            rows={others.rows}
            unit="my Brier score minus the closing price's"
            caption={`Only the soccer row can be recomputed here. The other two are stated figures as of ${others.asOf}, read from docs/evidence/CANONICAL_FIGURES.json.`}
          />
        </div>
        <p className={P}>A passing check means the published score follows from the published forecasts. It does not show how the forecasts were made, because the model and its training data are private.</p>
      </section>

      <section aria-labelledby="more">
        <h2 id="more" className={H2}>Other checks</h2>
        <ul className={`${P} list-disc space-y-2 pl-5`}>
          <li>
            <a href={githubDoc("REPRODUCE.md")} className={A}>All the commands</a>, including the one that re-checks the saved results.
            {v.saved ? ` The README shows a run of it over ${v.saved.total} scripts: ${v.saved.pass} pass, ${v.saved.fail} fail and ${v.saved.none} have no check of their own.` : ""}
          </li>
          <li><a href={githubDoc(SCRIPT)} className={A}>The check itself</a>, a short Python file, and <a href={githubDoc(HOLDOUT)} className={A}>the forecasts it scores</a>.</li>
          <li><Link href="/evidence/retractions/" prefetch={false} className={A}>What I withdrew</Link>, and why each figure failed.</li>
          <li><Link href="/faq/" prefetch={false} className={A}>Questions a reviewer asks</Link>, with the file behind each answer.</li>
        </ul>
      </section>
    </div>
  );
}
