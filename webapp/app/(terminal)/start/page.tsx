// app/(terminal)/start/page.tsx -- "Five minutes with this project": five stops for a reviewer,
// each one sentence and one link. Every figure is read from docs/evidence/CANONICAL_FIGURES.json
// or counted from the evidence packet's table at build time; none is typed. No query string is read.
import Link from "next/link";
import type { Metadata } from "next";
import { ReproduceBlock } from "@/components/showcase/ReproduceBlock";
import { fmtCount, fmtDecimal, fmtInterval, fmtSigned } from "@/components/evidence/kit";
import { githubDoc } from "@/components/shell/nav";
import { CANONICAL_PATH, figure } from "@/lib/canonicalFigures.server";
import { countWord } from "@/lib/analytics/novelCards";
import { basePath, pageMeta } from "@/lib/seo/meta";
import { SoccerFault } from "@/components/home/SoccerFault";
import { ByRole } from "./ByRole";
import { GapStrip, gapScale } from "@/components/home/GapChart";
import { RETRACTED_FIGURE, loadPacketTable } from "../evidence/retractions/packetTable";

export const metadata: Metadata = pageMeta("/start/", {
  title: "Five minutes with this project",
  description: "Five short stops for a reviewer: the main result, a withdrawn figure, the football tracking sample, one number to recompute, and what is private.",
});

const VERIFY_COMMAND = [
  "git clone --depth 1 https://github.com/neeljshah/court-vision.git",
  "cd court-vision",
  'pip install "numpy>=1.24"',
  "python -m scripts.platformkit.eval_gate.score_vs_close --csv docs/evidence/pregame_vs_close/soccer_ou25_holdout.csv --devig proportional",
].join("\n");

const A = "text-foreground underline underline-offset-2";

function Stop({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="border-t border-border pt-5">
      <h2 className="text-lg font-semibold text-foreground">{n}. {title}</h2>
      <div className="mt-2 flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </li>
  );
}

export default function StartPage() {
  const soccer = figure("soccer_ou25_pregame_vs_close");
  if (!soccer || soccer.n == null || soccer.model == null || soccer.close == null || soccer.gap == null || !soccer.ci95) {
    throw new Error(`start: ${CANONICAL_PATH} has no complete soccer_ou25_pregame_vs_close row`);
  }
  const retracted = (loadPacketTable() ?? []).filter((r) => r.status === "Retracted").map((r) => r.claim).join(" ");
  const withdrawn = RETRACTED_FIGURE.source.split("|").filter((f) => new RegExp(f).test(retracted)).length;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Five minutes with this project</h1>
        <p className="mt-2 text-base leading-relaxed text-foreground">
          I forecast games as probabilities and score them against the market. No model here scored better than the closing price.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          These five stops show the result, a mistake I found, a separate work sample, and how to check a number yourself.
        </p>
      </header>

      <ol className="m-0 flex list-none flex-col gap-6 p-0">
        <Stop n={1} title="The main result">
          <p data-testid="start-result">
            On {fmtCount(soccer.n)} soccer matches (over or under 2.5 goals) my forecast has a Brier score of {fmtDecimal(soccer.model)} and
            the closing price {fmtDecimal(soccer.close)}. Lower is better, so mine is worse by {fmtSigned(soccer.gap)} (95% interval {fmtInterval(soccer.ci95)}).
          </p>
          <div className="max-w-md">
            <GapStrip row={soccer} scale={gapScale([soccer])} label="Soccer over/under 2.5 goals" />
            <p className="m-0 text-xs">Blue line: the closing price. Amber: my gap to it, with its 95% interval. Further right is worse.</p>
          </div>
          <p><Link href="/analytics/calibration/" className={A}>See every sport against the closing price</Link></p>
        </Stop>
        <Stop n={2} title="A figure I withdrew">
          <p>
            I withdrew {countWord(withdrawn).toLowerCase()} of my own headline figures. The largest was a return figure: reading the scoring code showed that
            it followed the market&apos;s own favourite and never used my forecast.
          </p>
          <p><Link href="/evidence/retractions/" className={A}>Read each withdrawn figure and its cause</Link></p>
        </Stop>
        <Stop n={3} title="Football tracking from TV footage">
          <p>
            A separate work sample: a TV broadcast goes in and player positions on a pitch map come out. The page shows what works, what does not yet, and what was not measured.
          </p>
          {/* A plain static page in public/, outside the router: an <a>, not a <Link>. */}
          <p><a href={`${basePath()}/soccer-tracking/`} className={A}>Open the football tracking page</a></p>
        </Stop>
        <Stop n={4} title="Recompute one number yourself">
          <p>
            This scores the published soccer forecasts from stop 1 against the closing price. It needs Python 3.10 or later with NumPy.
          </p>
          <ReproduceBlock command={VERIFY_COMMAND} title="run on a public clone" />
          <p data-testid="start-expected">
            Expect n = {soccer.n}, a model score that rounds to {fmtDecimal(soccer.model)}, a closing-price score that rounds to {fmtDecimal(soccer.close)},
            and a gap that rounds to {fmtDecimal(soccer.gap)}.
          </p>
          <p><a href={githubDoc("docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md")} className={A}>What is in the file you are scoring</a></p>
        </Stop>
        <Stop n={5} title="What is private">
          <p>
            The forecasting engine, the tracking code, the raw data and the trained models are private, so most other scores cannot be recomputed from the public repository. Reviewers can ask me for read access.
          </p>
          <p><Link href="/evidence/" className={A}>See which file each claim comes from</Link></p>
        </Stop>
      </ol>
      <p className="m-0 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground"><SoccerFault /></p>
      <ByRole />
    </div>
  );
}
