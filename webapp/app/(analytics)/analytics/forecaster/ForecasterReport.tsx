import type { CSSProperties } from "react";
import Link from "next/link";
import { VerdictDot } from "@/components/analytics/VerdictDot";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { Depth, PageContents } from "@/components/charts/PageDepth";
import { RowChart } from "@/components/charts/RowChart";
import { count, pct } from "@/components/charts/answerMath";
import type { ForecasterArm, ForecasterArms, RerunRow } from "./forecaster.server";

const RERUN_URL = "https://github.com/neeljshah/court-vision/blob/master/docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md";

const sec: CSSProperties = { marginTop: 56 };
const eye: CSSProperties = { color: "var(--ink-3)", fontSize: 11, fontWeight: 700, letterSpacing: "0.13em", marginBottom: 10, textTransform: "uppercase" };
const h2: CSSProperties = { color: "var(--ink)", fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 500, letterSpacing: "-0.01em" };
const lede: CSSProperties = { color: "var(--ink-2)", fontSize: 16, lineHeight: 1.62, marginTop: 12, maxWidth: "62ch" };
const th: CSSProperties = { borderBottom: "1px solid var(--rule-strong)", color: "var(--ink-3)", fontSize: 11, letterSpacing: "0.06em", padding: "8px 12px", textAlign: "left", textTransform: "uppercase", whiteSpace: "nowrap" };
const td: CSSProperties = { borderBottom: "1px solid var(--rule)", color: "var(--ink-2)", fontSize: 13.5, fontVariantNumeric: "tabular-nums", padding: "9px 12px", whiteSpace: "nowrap" };

function display(value: number | string | null | undefined, digits = 3): string {
  if (typeof value === "number") return value.toFixed(digits);
  if (typeof value === "string" && value.trim()) return value;
  return "not published";
}

function artifactHref(path: string): string {
  const base = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
  return `${base}/data/forecaster/forecaster-arms.json#/${path}`;
}

function ReceiptLink({ path }: { path: string }) {
  return <a className="mono" href={artifactHref(path)} style={{ color: "var(--ink-3)", fontSize: 11.5 }}>{path.startsWith("arms/") ? "Receipt: row in the data file" : `Receipt: #${path}`}</a>;
}

function ArmComparison({ arm, index }: { arm: ForecasterArm; index: number }) {
  return (
    <article style={{ background: "var(--paper-raised)", border: "1px solid var(--rule)", borderRadius: 12, padding: "20px" }}>
      <div style={{ alignItems: "center", display: "flex", gap: 8 }}>
        <VerdictDot verdict="descriptive_only" />
        <strong style={{ color: "var(--ink)" }}>{arm.sport || "not published"}</strong>
      </div>
      <p style={{ ...lede, fontSize: 14, marginTop: 10 }}>
        Static Brier {display(arm.static_brier)}; score-only Brier {display(arm.score_only_brier)}; combined Brier {display(arm.combined_brier)}.
      </p>
      <p className="mono" style={{ color: "var(--ink-3)", fontSize: 11.5, marginTop: 10 }}>
        n={display(arm.n, 0)} / observed {display(arm.observed_on, 0)}
      </p>
      <ReceiptLink path={`arms/${index}`} />
    </article>
  );
}

export function ForecasterReport({ data, rerun = [] }: { data: ForecasterArms; rerun?: RerunRow[] }) {
  return (
    <div className="wrap" style={{ paddingBottom: 48, paddingTop: 56 }}>
      <header>
        <div style={eye}>In-game forecast</div>
        <h1 className="serif" style={{ color: "var(--ink)", fontSize: "clamp(2.6rem,5.5vw,4rem)", fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.05 }}>
          In-game forecasts, measured against our own pregame forecast.
        </h1>
      </header>
      {rerun.length ? <PageAnswer
        question="How much does knowing the score improve our own pregame win probability?"
        answer={<>A lot, and most of it comes from the score itself. {rerun.map((row) => `${row.sport}: the Brier score (squared error, lower is better) falls from ${row.staticBrier.toFixed(3)} to ${row.combinedBrier.toFixed(3)}, and our pregame rating supplies ${pct(row.ratingShare)} of that drop.`).join(" ")}</>}
        sample={<>{rerun.map((row) => `${row.sport} ${count(row.games)} games; 95% interval on the rating's part ${pct(row.ratingShareCi[0])} to ${pct(row.ratingShareCi[1])}`).join(". ")}. From the <a href={RERUN_URL}>stricter re-run of 2026-09-04</a>.</>}
        notShown={<>A market comparison. Against live market prices the in-game win-probability models are behind on MLB and international soccer; on NBA they are behind at the end of the first quarter and unresolved at the later checkpoints. See the <Link href="/analytics/calibration/">calibration page</Link> and section B of <a href="https://github.com/neeljshah/court-vision/blob/master/EVIDENCE.md">EVIDENCE.md</a>.</>}
      /> : <p style={lede}>This is not a market comparison. The re-run record is not available in this build.</p>}
      <PageContents items={rerun.length ? [["steps-h", "Three forecasts, one chart"], ["rating-h", "What the rating adds"], ["rerun-h", "Stricter re-run"], ["first-h", "First published figures"], ["split-h", "Where the improvement comes from"]] : [["first-h", "First published figures"], ["split-h", "Where the improvement comes from"]]} />
      <p style={lede}>
        The page compares three versions of our own forecast. Static uses only the pregame team ratings. Score-only uses only the game state. Combined uses both.
      </p>
      <section aria-label="Reading trail" style={{ borderTop: "1px solid var(--rule)", color: "var(--ink-2)", fontSize: 14, margin: "18px 0 26px", paddingTop: 14 }}>
        <p className="overline">Reading trail</p>
        <p style={{ marginTop: 6 }}>Start here: <Link href="/analytics/calibration/">Calibration reliability</Link></p>
        <p style={{ marginTop: 4 }}>Next: <Link href="/analytics/state-reliability/">State reliability</Link></p>
      </section>

      {rerun.length ? <>
        <Depth id="steps-h" title="Three forecasts, one chart">
          <RowChart id="three-forecasts" axisLabel="Brier score (lower is better)" format={(value) => value.toFixed(3)}
            title={rerun.every((row) => row.staticBrier - row.scoreOnlyBrier > row.scoreOnlyBrier - row.combinedBrier) ? "Knowing the score does most of the work in both sports" : "How each step changes the score"}
            rows={rerun.map((row) => ({ key: row.sport, label: row.sport, sub: `${count(row.games)} games`, points: [
              { name: "Static", value: row.staticBrier, tone: "third" as const }, { name: "Score-only", value: row.scoreOnlyBrier, tone: "market" as const }, { name: "Combined", value: row.combinedBrier, tone: "model" as const }] }))}
            caption="From the stricter re-run. Static is our pregame forecast, score-only uses just the game state, combined uses both. No mark here is a market price. Compare the marks inside a row, not the two sports with each other: their pregame forecasts start from different scores." />
        </Depth>
        <Depth id="rating-h" title="What the pregame rating adds">
          <RowChart id="rating-share" axisLabel="Part of the drop in Brier score that comes from the rating" format={(value) => pct(value)}
            title={`The rating supplies ${rerun.map((row) => `${pct(row.ratingShare)} of the drop in ${row.sport}`).join(" and ")}`}
            rows={rerun.map((row) => ({ key: row.sport, label: row.sport, sub: `${count(row.games)} games`, ci: row.ratingShareCi, points: [{ name: "Part from the rating", value: row.ratingShare }] }))}
            caption="The rest of the drop comes from the score itself, which any viewer can see. The axis is a fraction: 0.1 is 10%. The intervals are the ones published with the re-run." />
        </Depth>
      </> : null}

      {rerun.length ? <section style={{ ...sec, marginTop: 32 }} aria-labelledby="rerun-h">
        <h2 id="rerun-h" style={h2}>The stricter re-run</h2>
        <p style={lede}>These are the figures to quote. The re-run scored every admitted game with the test games held out in blocks of time. It did not reproduce the first published values below: the order of the three versions is the same, and the pregame rating adds less.</p>
        <table className="pa-table" role="table" aria-label="Stricter re-run">
          <thead><tr><th scope="col">Sport</th><th scope="col">Games</th><th scope="col">Static</th><th scope="col">Score-only</th><th scope="col">Combined</th><th scope="col">Part of the drop from the rating, 95% interval</th></tr></thead>
          <tbody role="rowgroup">{rerun.map((row) => <tr key={row.sport} role="row">
            <th scope="row" role="rowheader">{row.sport}</th>
            <td role="cell" data-label="Games">{count(row.games)}</td>
            <td role="cell" data-label="Static Brier">{row.staticBrier.toFixed(3)}</td>
            <td role="cell" data-label="Score-only Brier">{row.scoreOnlyBrier.toFixed(3)}</td>
            <td role="cell" data-label="Combined Brier">{row.combinedBrier.toFixed(3)}</td>
            <td role="cell" data-label="Part from the rating">{pct(row.ratingShare)} [{pct(row.ratingShareCi[0])}, {pct(row.ratingShareCi[1])}]</td>
          </tr>)}</tbody>
        </table>
      </section> : null}

      <section style={sec}>
        <div style={eye}>First published figures, not reproduced exactly</div>
        <h2 id="first-h" style={h2}>The first published figures</h2>
        <p style={lede}>{data.measurement?.identity || "not published"}</p>
        <p style={lede}>Both results come from one public data file. The analysis scripts it names are not in the public repository. Most of the improvement comes from the score itself, as the method document explains: <a href="https://github.com/neeljshah/court-vision/blob/master/docs/INGAME_PROOF.md">docs/INGAME_PROOF.md</a>.</p>
        {data.arms.length ? (
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", marginTop: 24 }}>
            {data.arms.map((arm, index) => <ArmComparison arm={arm} index={index} key={arm.sport || index} />)}
          </div>
        ) : <p style={lede}>not published</p>}
      </section>

      <section style={sec}>
        <div style={eye}>First published figures, not reproduced exactly</div>
        <h2 id="split-h" style={h2}>Where the improvement comes from</h2>
        <div aria-label="In-game conditioning measurements" data-scroll-region tabIndex={0} role="region" style={{ marginTop: 20, overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", minWidth: 720, width: "100%" }}>
            <thead><tr><th scope="col" style={th}>Sport</th><th scope="col" style={th}>Static</th><th scope="col" style={th}>Score-only</th><th scope="col" style={th}>Combined</th><th scope="col" style={th}>From the score alone</th><th scope="col" style={th}>Added by the rating</th><th scope="col" style={th}>Receipt</th></tr></thead>
            <tbody>{data.arms.map((arm, index) => <tr key={`${arm.sport}-${index}`}><th scope="row" style={{ ...td, color: "var(--ink)", fontWeight: 600 }}>{arm.sport || "not published"}</th><td style={td}>{display(arm.static_brier)}</td><td style={td}>{display(arm.score_only_brier)}</td><td style={td}>{display(arm.combined_brier)}</td><td style={td}>{display(arm.mechanical_share, 0)}</td><td style={td}>{display(arm.model_prior_share, 0)}</td><td style={td}><ReceiptLink path={`arms/${index}`} /></td></tr>)}</tbody>
          </table>
        </div>
        <p className="mono" style={{ color: "var(--ink-3)", fontSize: 11.5, marginTop: 12 }}>As of {display(data.as_of, 0)}. The last two columns split the improvement: the part from the score alone, and what the pregame rating adds on top. A negative change means a lower, better Brier score. All figures are rounded, so subtracting the scores shown can differ from the recorded share by 0.001. Each row links to the public data file it comes from.</p>
      </section>
    </div>
  );
}
