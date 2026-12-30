// RejectedIdeas.tsx -- the rejected ideas by name: a chart of reasons for each sport, three
// rejections worked through, and the full list. All of it from the four public ledgers
// (components/evidence/ledgerIdeas.server). Server component.
import "@/components/depth/rows.css";
import { Panel, PanelHead, Num } from "@/components/ui/terminal";
import { BarRows } from "@/components/evidence/BarRows";
import { blobUrl } from "@/components/evidence";
import { LEDGER_EXPORT, REASONS, ledgerPath, type Example, type Reason, type SportIdeas } from "@/components/evidence/ledgerIdeas.server";

const LINK = "underline underline-offset-2";
const REASON_KEYS = Object.keys(REASONS) as Reason[];

export function ReasonsBySport({ sports }: { sports: SportIdeas[] }) {
  const countOf = (s: SportIdeas, r: Reason) => s.ideas.filter((i) => i.reason === r).length;
  const max = Math.max(...sports.flatMap((s) => REASON_KEYS.map((r) => countOf(s, r))));
  const [out, all] = [sports.reduce((t, s) => t + s.ideas.length, 0), sports.reduce((t, s) => t + s.total, 0)];
  return (
    <Panel>
      <PanelHead title="why ideas were rejected, by sport" />
      <div className="p-4">
        <p className="m-0 text-base leading-relaxed text-foreground" data-role="ideas-total">
          <Num>{out}</Num> of <Num>{all}</Num> beliefs about the four sports did not hold up, or could not be tested.
        </p>
        <div className="mt-4 grid gap-x-8 gap-y-6 lg:grid-cols-2" data-testid="reasons-by-sport">
          {sports.map((s) => (
            <BarRows key={s.key} chart={{
              title: `${s.name}: ${s.ideas.length} of ${s.total} ideas`,
              unit: "Number of ideas; all four charts use one scale",
              max,
              rows: REASON_KEYS.map((r) => ({ label: REASONS[r].label, bars: [{ value: countOf(s, r), text: String(countOf(s, r)) }] })),
              caption: `Each idea counts once: I joined its repeat runs, also those the ledger files under another name. The other ${s.total - s.ideas.length} held up in every test that could be run.`,
            }} />
          ))}
        </div>
        <dl className="mb-0 mt-5 grid gap-x-8 gap-y-2 border-t border-border pt-4 text-sm sm:grid-cols-2">
          {REASON_KEYS.map((r) => (
            <div key={r}>
              <dt className="font-medium text-foreground">{REASONS[r].label}</dt>
              <dd className="m-0 leading-relaxed text-muted-foreground">{REASONS[r].meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="mb-0 mt-4 text-xs leading-relaxed text-muted-foreground">
          Counted from <a className={`${LINK} break-all`} href={blobUrl(LEDGER_EXPORT)}>{LEDGER_EXPORT}</a>, an export of the
          four public test ledgers. I sorted the ideas into the four reasons from each row&apos;s result and p-value. The
          tests describe past games; many were run on the same data, so some may have passed by luck.
        </p>
      </div>
    </Panel>
  );
}

export function WorkedExamples({ examples }: { examples: Example[] }) {
  return (
    <Panel>
      <PanelHead title="three rejections, step by step" />
      <ol className="m-0 list-none divide-y divide-border p-0" data-testid="worked-examples">
        {examples.map((e, i) => (
          <li key={e.key} className="p-4">
            <p className="microlabel m-0">example {i + 1}: {REASONS[e.reason].label}</p>
            <h3 className="mt-1 text-base font-semibold leading-snug text-foreground">&quot;{e.idea}&quot;</h3>
            <p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">The test.</strong> {e.test}</p>
            <BarRows chart={e.chart} level={4} className="mt-4" />
            <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-foreground"><strong>The decision.</strong> {e.decision}</p>
            <p className="mb-0 mt-2 break-words text-xs text-muted-foreground">
              Rows named <code>{e.key}</code> in <a className={`${LINK} break-all`} href={blobUrl(ledgerPath(e.sport))}>{ledgerPath(e.sport)}</a>.
              The rows are public; the test code and the raw data are private, so the figures can be read but not recomputed.
            </p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function IdeaList({ sports }: { sports: SportIdeas[] }) {
  return (
    <Panel>
      <PanelHead title="the rejected ideas, by name" />
      <p className="m-0 px-4 pt-4 text-sm leading-relaxed text-muted-foreground">
        Each line puts one tested belief in plain words. It is on this list because the data did not back it here.
        That does not show the belief is false everywhere. Open a sport to read its list.
      </p>
      {sports.map((s, n) => (
        <section key={s.key} id={`ideas-${s.key}`} className="scroll-mt-20 border-b border-border px-4 py-3 last-of-type:border-0">
          <details open={n === 0}>
          <summary className="cursor-pointer py-1 text-base text-foreground">
            <h3 className="m-0 inline text-base font-semibold">{s.name}</h3> <span className="text-sm text-muted-foreground">{s.ideas.length} ideas</span>
          </summary>
          <div role="region" aria-label={`${s.name} rejected ideas`} tabIndex={0} className="relative mt-2 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <table className="rows-stack rows-compact w-full border-collapse text-left text-sm" data-testid={`ideas-${s.key}`}>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="microlabel py-1.5 pr-3">Idea</th>
                  <th scope="col" className="microlabel px-3 py-1.5">Why it is here</th>
                  <th scope="col" className="microlabel px-3 py-1.5 text-right">Test rows</th>
                  <th scope="col" className="microlabel py-1.5 pl-3 text-right">Largest sample</th>
                </tr>
              </thead>
              <tbody>
                {s.ideas.map((i) => (
                  <tr key={i.key} className="border-b border-border align-top hover:bg-surface-2">
                    <td className="py-1.5 pr-3 text-foreground" title={i.key}>{i.name}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{REASONS[i.reason].label}</td>
                    <td data-prefix="test rows" className="px-3 py-1.5 text-right"><Num>{i.runs}</Num></td>
                    <td data-prefix="largest sample" className="py-1.5 pl-3 text-right"><Num>{i.sample == null ? "not recorded" : i.sample.toLocaleString("en-US")}</Num></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </details>
        </section>
      ))}
      <p className="m-0 border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        The unit of the sample differs by idea: games, teams, players, shots, pitches or points. The full rows, with the size of
        each effect and its p-value, are in the ledgers:{" "}
        {sports.map((s, i) => <span key={s.key}>{i > 0 && ", "}<a className={LINK} href={blobUrl(ledgerPath(s.key))}>{s.name}</a></span>)}.
      </p>
    </Panel>
  );
}
