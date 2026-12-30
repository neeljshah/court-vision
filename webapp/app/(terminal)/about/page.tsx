// app/(terminal)/about/page.tsx -- About: what CourtVision is, how it is built, what it
// is not, methods links, and the author with contact. Calibration language only (see
// .claude/rules/no-edge-claims.md). The commit figures are counted from the public git
// history (about/commitCounts.ts): the sentence carries the method and the count date, and
// the receipt chip names the commands. ASCII only.
import Link from "next/link";
import { CONTACT_EMAIL, GITHUB, PORTFOLIO, githubDoc } from "@/components/shell/nav";
import type { Metadata } from "next";
import { basePath, pageMeta } from "@/lib/seo/meta";
import { FIGURES, RETRACTED_TOKENS } from "@/lib/figures";
import { headlineFigures } from "@/lib/canonicalFigures.server";
import { CommandText } from "@/components/showcase/CommandText";
import { FigureBand } from "@/components/home/FigureBand";
import { OnThisPage } from "@/components/home/OnThisPage";
import { SoccerFault } from "@/components/home/SoccerFault";
import { SportTable } from "./SportTable";
import { ReceiptChip, Term } from "@/components/evidence";
import {
  COMMIT_COUNTS, COMMIT_COUNT_COMMANDS, COMMIT_COUNT_RECEIPT, COMMIT_HISTORY_URL, agentShare, fmtCommits,
} from "./commitCounts";

export const metadata: Metadata = pageMeta("/about/", {
  title: "About the project and Neel Shah",
  description:
    "What CourtVision is, how it was built, what it is not, and how to contact its author.",
});

const NOT_THIS = [
  "It is not a betting product and has no order path. Every desk figure is in paper units.",
  "It does not price games better than the market. Pregame, the model trails the devigged closing price, and on NBA moneyline the interval includes zero, so we cannot tell.",
  "The forward paper series has no calibration verdict yet. The receipts say why.",
  "Pages show a dated static snapshot, not live data.",
];

const H2 = "scroll-mt-20 text-lg font-semibold text-foreground";
const P = "text-sm leading-relaxed text-muted-foreground";
const A = "text-foreground underline underline-offset-2";

const MARKET: Record<string, string> = { mlb: "MLB winner", soccer: "soccer over/under 2.5 goals", nba: "NBA winner" };

export default function AboutPage() {
  const pregame = headlineFigures();
  if (pregame.some((f) => f.n == null || f.model == null || f.close == null)) throw new Error("about: a pregame row has no n, model or close");
  const better = pregame.filter((f) => f.model! < f.close!).length;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">About CourtVision</h1>
        <p className={`mt-2 ${P}`}>
          A calibrated sports forecaster that publishes its own scorecard against the market,
          including the losses, the tests that found nothing and the figures I withdrew. Its headline finding: the pregame model does not
          price games better than the market. It trails the{" "}
          <Term id="devigged-close">devigged closing price</Term> (the last market price before the
          start, with the bookmaker&apos;s margin removed) on MLB moneyline and soccer
          over/under 2.5; on NBA moneyline the interval includes zero, so we cannot tell.
          Each headline figure names its source artifact and as-of date, and the evidence packet is the truth source.
        </p>
        <p className={`mt-2 ${P}`} data-testid="about-why">The aim is a forecaster whose every number someone else can check against the market.</p>
      </header>

      <FigureBand
        label="The project in three figures"
        items={[
          { value: pregame.reduce((a, f) => a + f.n!, 0).toLocaleString("en-US"), text: "games scored against the market price before the start" },
          { value: `${better} of ${pregame.length}`, text: "comparisons in which my model scored better than that price" },
          { value: String(RETRACTED_TOKENS.length), text: "headline figures withdrawn after my own checks" },
        ]}
        note={`Games: ${pregame.map((f) => `${MARKET[f.sport] ?? f.sport} ${f.n!.toLocaleString("en-US")}`).join(", ")}. Measured ${[...new Set(pregame.map((f) => f.as_of))].join(", ")}. The NBA price is a saved ESPN price, not established as the final one, and the soccer row is provisional.`}
      />

      <OnThisPage stops={[
        { href: "#sports", label: "Sport by sport" }, { href: "#how", label: "How it is built" },
        { href: "#tracking", label: "Tracking" }, { href: "#open", label: "Public and private" },
        { href: "#next", label: "What is next" }, { href: "#author", label: "Contact" },
      ]} />

      <section aria-labelledby="what">
        <h2 id="what" className={H2}>What it is</h2>
        <p className={`mt-2 ${P}`}>
          CourtVision makes probability forecasts for NBA, MLB, soccer and tennis games, before
          and during play. It scores them out of sample with the{" "}
          <Term id="brier">Brier score</Term>: against the devigged closing price before a game,
          and, for MLB, international soccer and NBA, against the live market during it, where the
          model is behind or the sample is too small to tell. The goal is calibration: a 60% forecast should
          come true about 60% of the time. Each headline forecast score carries an as-of date, a
          source file and a verdict word taken from the{" "}
          <a href={githubDoc("docs/JOB_EVIDENCE_PACKET.md")} className={A}>evidence packet</a>.
        </p>
      </section>

      <section aria-labelledby="sports">
        <h2 id="sports" className={H2}>Sport by sport</h2>
        <p className={`mt-2 ${P}`}>
          The gap is my model&apos;s Brier score minus the market&apos;s. Lower is better, so a plus means mine is worse. In-game rows
          compare with the live Kalshi price at the same moments, measured before I repaired how games and prices were
          matched. The MLB verdict held after the repair.
        </p>
        <SportTable />
        <p className={`mt-3 ${P}`}><SoccerFault /></p>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className={H2}>How it is built</h2>
        <p className={`mt-2 ${P}`}>
          I directed coding agents to build it. I set the goals, the validation rules and the
          acceptance bars; agents wrote most of the code, tests and documentation. One decision
          of mine, for example: the former headline return figure was
          withdrawn once its grader was found never to read the model. Counted from git log at commit {COMMIT_COUNTS.sha} on {COMMIT_COUNTS.asOf},{" "}
          {fmtCommits(COMMIT_COUNTS.agentCoAuthored)} of the {fmtCommits(COMMIT_COUNTS.total)} commits
          on the public {COMMIT_COUNTS.branch} branch ({agentShare()}) carry a Co-Authored-By trailer
          naming Claude or Codex, and the true agent share is higher because older and automated
          commits carry no trailer (
          <a href={githubDoc("CONTRIBUTING.md")} className={A}>CONTRIBUTING.md</a>). Results that
          failed later checks were withdrawn in public and are listed on the{" "}
          <Link href="/evidence/retractions/" prefetch={false} className={A}>retraction record</Link>.
        </p>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-muted-foreground">
          The two commands behind the counts:
          <ReceiptChip
            source="git log (public master)"
            asOf={COMMIT_COUNTS.asOf}
            status="descriptive_only"
            href={COMMIT_HISTORY_URL}
            note={COMMIT_COUNT_RECEIPT}
          />
        </p>
        <pre data-testid="commit-count-command" className="m-0 mt-2 border border-border bg-card px-3 py-2.5">
          <CommandText text={`${COMMIT_COUNT_COMMANDS.total}\n${COMMIT_COUNT_COMMANDS.agentCoAuthored}`} />
        </pre>
      </section>

      <section aria-labelledby="tracking">
        <h2 id="tracking" className={H2}>Tracking from TV footage</h2>
        <p className={`mt-2 ${P}`}>
          A football broadcast goes in and player positions on the pitch come out, with teams,
          shirt numbers, names and the ball. It is a work sample with spot checks and stated limits:
          the map is off in most wide shots, and the error of a player&apos;s position is not measured yet. The earlier basketball pipeline is
          paused. A new one has partial checks on short clips in public (
          <a href={`${basePath()}/tracking/basketball/`} className={A}>every check so far</a>) and no full-game result yet. Tennis
          and baseball are planned. See the{" "}
          <a href={`${basePath()}/soccer-tracking/`} className={A}>football tracking page</a> and the{" "}
          <a href={`${basePath()}/tracking/`} className={A}>tracking plan by sport</a>. The{" "}
          <a href="https://github.com/neeljshah/court-vision/blob/master/docs/FOOTBALL_TRACKING.md" className={A}>write-up</a> and the{" "}
          <a href="https://github.com/neeljshah/court-vision/blob/master/docs/FOOTBALL_TRACKING_QA.md" className={A}>questions and answers</a> are on GitHub.
        </p>
      </section>

      <section aria-labelledby="open">
        <h2 id="open" className={H2}>What is public and what is private</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="border border-border bg-card p-3">
            <h3 className="m-0 text-base font-semibold text-foreground">Public</h3>
            <ul className={`m-0 mt-1 list-disc space-y-1 pl-5 ${P}`}>
              <li>This site, the documents and the evidence records.</li>
              <li>The scoring code, and a file of held-out soccer forecasts you can score with it.</li>
              <li>A short sample of the football tracking output.</li>
            </ul>
          </div>
          <div className="border border-border bg-card p-3">
            <h3 className="m-0 text-base font-semibold text-foreground">Private</h3>
            <ul className={`m-0 mt-1 list-disc space-y-1 pl-5 ${P}`}>
              <li>The forecasting engine and its servers.</li>
              <li>The tracking code and the trained models.</li>
              <li>The raw data. Reviewers can ask me for read access.</li>
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="not" className="border border-border bg-card p-4">
        <h2 id="not" className={H2}>What this is not</h2>
        <ul className={`mt-2 list-disc space-y-1 pl-5 ${P}`}>
          {NOT_THIS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </section>

      <section aria-labelledby="next">
        <h2 id="next" className={H2}>What is next</h2>
        <p className={`mt-2 ${P}`}>
          The published forward paper record ends {FIGURES.forward_window_end.value}. No verdict is given until each cell reaches its {FIGURES.forward_cell_floor_games.value}-game
          floor. The in-game models fitted to NBA data also need a new dated pre-registration before they can be scored. The
          earlier basketball tracking pipeline stays paused; a new one, built on my own models, was started in
          December 2026. Its{" "}
          <a href={`${basePath()}/tracking/basketball/`} className={A}>partial checks on short clips</a> are public, and it has no full-game result yet. Football tracking is the active work.
        </p>
      </section>

      <section aria-labelledby="methods">
        <h2 id="methods" className={H2}>Methods</h2>
        <ul className={`mt-2 list-disc space-y-1 pl-5 ${P}`}>
          <li><Link href="/how-it-works/" prefetch={false} className={A}>How it works</Link>: from raw data to a calibrated forecast.</li>
          <li><Link href="/analytics/explainers/" prefetch={false} className={A}>Explainers</Link>: short essays on the methods.</li>
          <li><Link href="/methodology/" prefetch={false} className={A}>Methodology</Link>: how each number is checked and labelled.</li>
          <li><a href={githubDoc("docs/GLOSSARY.md")} className={A}>Glossary</a>: the terms used on this site.</li>
          <li><a href={githubDoc("REPRODUCE.md")} className={A}>Reproduce</a>: commands to re-run the checks.</li>
        </ul>
      </section>

      <section aria-labelledby="author">
        <h2 id="author" className={H2}>Author and contact</h2>
        <p className={`mt-2 ${P}`} data-testid="open-to">
          Open to data-science / forecasting, quant-research, ML-engineering and analytics-engineering roles.
        </p>
        <p className={`mt-2 ${P}`}>
          Built by Neel Shah, who has three years of data-science coursework at the University of
          Iowa.
        </p>
        <ul className={`mt-2 space-y-1 ${P}`}>
          <li>Email: <a href={`mailto:${CONTACT_EMAIL}`} className={A}>{CONTACT_EMAIL}</a></li>
          <li>GitHub: <a href={GITHUB} className={A}>{GITHUB.replace("https://", "")}</a></li>
          <li>Portfolio: <a href={PORTFOLIO} className={A}>{PORTFOLIO.replace("https://", "").replace(/\/$/, "")}</a></li>
        </ul>
      </section>
    </div>
  );
}
