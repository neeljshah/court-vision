import type { Metadata } from "next";
import Link from "next/link";
import { NovelPictures, seasonSpan, type NovelPictureData } from "@/components/analytics/novel/NovelPictures";
import { FigureBand, PageContents } from "@/components/analytics/novel/RowPlot";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, pct, sportInText } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";
import { artifactUrl } from "@/lib/analytics/artifactProvenance";
import { countWord, type CardVerdict } from "@/lib/analytics/novelCards";
import { getNovelCards } from "@/lib/analytics/novelCards.server";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/novel/", {
  title: "Experimental measurements",
  description: "Published experimental measurements with their results, intervals, and declared limitations.",
});

const baseName = (path: string) => path.split(/[\\/]/).pop() || path;
const verdictClass = (verdict: CardVerdict) => ({
  confirmed: "d-conf", null: "d-null", contradicted: "d-reject", descriptive: "d-desc", mixed: "d-desc", "under-review": "d-reject",
}[verdict]);
const verdictLabel = (verdict: CardVerdict) => verdict === "mixed" ? "mixed results" : verdict;

const GATE = [
  ["Prior-art search", "The definition is searched against published literature and the public analytics canon before it is built. The verdict remains visible when someone reached most of the way there first."],
  ["Buildability check", "The stat must be computable from data already in the project, with no new scrape. Some of those source files are not published; each card says which."],
  ["Adversarial re-derivation", "The result is rebuilt by a different route where one exists, specifically to try to break it. Disagreement between methods is printed rather than hidden."],
  ["Declared confounds", "Every stat publishes what could make it wrong: sparse tail buckets, excluded sports, absolute-move churn, or model misspecification. Confounds are part of the stat."],
  ["Descriptive scope", "These are measurements of observed structure and model behavior. Each artifact states its result and limits together."],
];

// Plain wording of the limitation each artifact declares, where the original is written for its builder.
const LIMIT: Record<string, string> = {
  novel_line_half_life: "Moves in both directions are added up, so this measures activity, not how far the price travelled. Prices that jump back and forth make it larger.",
  novel_live_clock_fraction: "Two runs, one goal and a basketball lead are not equal leads, and innings are not minutes. Compare the sports only loosely.",
  novel_load_bearing_index: "Players miss games because of injuries, rest and one-sided scores, and someone replaces them. None of that is allowed for.",
  novel_market_foresight_premium: "It compares the market with one simple model that knows only the game state. A gap can mean news in the price or a weak model.",
};

// Plain wording of each artifact's metric_definition / formula field.
const DEFINITION: Record<string, string> = {
  novel_line_half_life: "How many hours before the start half of all recorded pre-game price movement, counting moves in both directions, has already happened, interpolated between time buckets.",
  novel_live_clock_fraction: "Take the lead size that settles closest to half of all games. This is the median share of the game clock played when a lead that size is reached and then kept.",
  novel_load_bearing_index: "The largest gap in a team's chance of winning with and without one player, estimated in two ways: from on/off ratings, and from games played and missed.",
  novel_market_foresight_premium: "The model's Brier score minus the market's, as a share of a scoreboard-only forecast's Brier score, divided by the uncertainty left in the game (in bits, never less than 0.15). Above zero means the market was closer.",
  novel_overreaction_harvest_gap: "The average gap between the price after an in-game move of at least 3 points and how often the outcome happened, multiplied by how far the model falls short of being the closer forecast half the time when it disagrees most with the market.",
  novel_pitch_repeat_excess: "How often a pitcher throws the same pitch type twice in a row, minus how often his own pitch mix at that count would produce a repeat.",
  novel_rest_asymmetry: "How often the home team wins for each difference in rest days between the two teams. For games with a recorded price, also that frequency minus the market's pregame forecast.",
  novel_schedule_fatigue_tax: "The share of a team's games played on back-to-back days, multiplied by a measured back-to-back effect.",
  novel_starter_rest_absorption: "How often a team wins for each number of rest days its starting pitcher had, and that frequency minus the closing market forecast.",
};

export default function NovelStatsPage() {
  const cards = getNovelCards();
  const pictures = {
    rest: snapshot("novel_rest_asymmetry"), starter: snapshot("novel_starter_rest_absorption"),
    line: snapshot("novel_line_half_life"), foresight: snapshot("novel_market_foresight_premium"),
    games: snapshot<{ sports: NovelPictureData["games"] }>("calibration_stability").sports,
  } as NovelPictureData;
  const sports = Object.entries(pictures.foresight.results);
  const { rest_differential: rest, contrast_vs_equal_rest: contrasts, season_stability: seasons } = pictures.rest.panels;
  const restCells = rest.cells.filter((cell) => !cell.masked && cell.home_win_frequency !== null);
  const starter = pictures.starter.panels;
  const [tired, fresh] = [restCells[0], restCells[restCells.length - 1]];
  const clearStarts = starter.contrast_vs_standard.filter((item) => item.excludes_zero).length;

  return (
    <div className="wrap nv">
      <p className="overline">Experimental measurements</p>
      <h1 className="serif an-title">{countWord(cards.length)} published experimental measurements</h1>
      <FigureBand items={[
        ...sports.map(([sport, { checkpoints }]) => {
          const behind = checkpoints.filter((item) => item.market_skill > item.model_skill).length;
          return { value: `${behind} of ${checkpoints.length}`, text: `points in ${sportInText(sport)} games at which the market price was closer to the results than my model`,
            sample: `${count(pictures.games[sport]?.n_games)} games, no interval`, date: pictures.foresight.as_of, share: behind / checkpoints.length };
        }),
        { value: pct(fresh.home_win_frequency!), text: `of games were won by the NBA home team when it had the largest rest advantage, against ${pct(tired.home_win_frequency!)} when it had the largest disadvantage`,
          sample: `${count(fresh.n_games)} and ${count(tired.n_games)} games`, date: pictures.rest.as_of, share: fresh.home_win_frequency! },
        { value: `${clearStarts} of ${starter.contrast_vs_standard.length}`, text: "rest groups of MLB starting pitchers that differ clearly from four days",
          sample: `${count(starter.rest_buckets.n_starts)} team starts`, date: pictures.starter.as_of, share: clearStarts / starter.contrast_vs_standard.length },
      ]} />
      <p className="nv-lede">
        Each measurement was searched against prior art before it was built, re-derived to try to break it,
        and published with the confounds that could change its interpretation.
      </p>
      <p className="nv-meta mono">{cards.length} stats; each number below is lifted from its committed artifact.</p>

      <PageAnswer
        question="What do these measurements say about my model, rest days and winning?"
        answer={<>The weakest result comes first: during games my model was further from the results than the market price at {sports.map(([sport, { checkpoints }]) => `${checkpoints.filter((item) => item.market_skill > item.model_skill).length} of ${checkpoints.length} ${sportInText(sport)} points`).join(" and ")}. It was also worse than a scoreboard-only forecast at {sports.map(([, { checkpoints }]) => checkpoints.filter((item) => item.model_skill < 0).length).join(" and ")} of them. NBA home teams won {pct(restCells[restCells.length - 1].home_win_frequency!)} with the largest rest advantage and {pct(restCells[0].home_win_frequency!)} with the largest disadvantage, but only {contrasts.filter((item) => item.excludes_zero).length} of {contrasts.length} groups differs clearly from equal rest. For MLB starting pitchers, {starter.contrast_vs_standard.filter((item) => item.excludes_zero).length} of {starter.contrast_vs_standard.length} rest groups differ clearly from four days.</>}
        sample={<>Model and market: {sports.map(([sport]) => `${count(pictures.games[sport]?.n_games)} ${sportInText(sport)} games`).join(" and ")}, with no interval published. Rest: {count(rest.n_games)} NBA games from {seasonSpan(seasons)} and {count(starter.rest_buckets.n_starts)} MLB team starts from {seasonSpan(starter.season_stability)}, with 95% intervals in the charts below.</>}
        notShown={<>Causes. Teams, travel and schedules differ between the rest groups, and only one simple model is compared with the market. The other measurements are in the cards further down.</>}
      />
      <PageContents items={[["rest", "Rest and winning"], ["prices", "Price movement"], ["market", "My model against the market"], ["cards", "All measurements"], ["checks", "How they are published"]]} />
      <NovelPictures data={pictures} />

      <h2 id="cards" className="serif nv-h2 nv-cards-title">All {countWord(cards.length).toLowerCase()} measurements</h2>
      <div className="nv-grid">
        {cards.map((card, index) => (
          <article key={card.id} className={`nv-card is-${card.verdict}`} data-testid={`novel-card-${card.id}`}>
            <div className="nv-top">
              <span className="mono nv-n">{String(index + 1).padStart(2, "0")}</span>
              <span className="mono nv-verdict"><span className={`dot ${verdictClass(card.verdict)}`} />{verdictLabel(card.verdict)}</span>
            </div>
            <h3 className="serif nv-name">{card.title} <span className="mono nv-abbrev">{card.abbrev}</span></h3>
            {DEFINITION[card.id] ? <p className="nv-result">{DEFINITION[card.id]}</p> : null}
            <div className="nv-figure">
              <div className={`nv-value tnum${card.lead.length > 12 ? " is-long" : ""}`}>{card.lead}</div>
              <div className="nv-unit">{card.leadLabel}</div>
              <p className="mono nv-denominator">{card.denominator}</p>
              {card.interval ? <p className="mono nv-interval">95 percent interval {card.interval}</p> : null}
            </div>
            <p className="nv-result">{card.result}</p>
            <p className="nv-limit"><span>Limitation</span>{LIMIT[card.id] ?? card.limitation}</p>
            <div className="nv-foot">
              <details className="nv-files"><summary>Source files and dates<span className="sr-only"> for {card.title}</span></summary><div className="mono nv-src">
                {card.sourceArtifacts.map((source) => artifactUrl(source)
                  ? <a key={source} href={artifactUrl(source) || undefined} download>{baseName(source)}</a>
                  : <div key={source}>{baseName(source)} (not published)</div>)}
                <div className="nv-asof">{card.snapshot}</div>
                {card.estimatorWindows.map(([label, value]) => <div className="nv-asof" key={label}>{label}: {value}</div>)}
                {card.confoundCount ? <div className="nv-asof">{card.confoundCount} confounds declared</div> : null}
              </div></details>
              <Link className="nv-link" href={`/analytics/m/${card.id}`}>Open the measurement page<span className="sr-only">: {card.title}</span></Link>
            </div>
          </article>
        ))}
      </div>

      <section className="nv-gate" id="checks">
        <p className="overline">Publication checks</p>
        <h2 className="serif nv-h2">How these measurements are published</h2>
        <details><summary>The {countWord(GATE.length).toLowerCase()} checks, one by one</summary><ol className="nv-steps">
          {GATE.map(([title, body]) => <li key={title}><div><h3 className="nv-step-t">{title}</h3><p>{body}</p></div></li>)}
        </ol></details>
        <p className="nv-close">Each card states its limits and names its source files. Files marked (not published) are not in the public repository, so the cards that rely on them can be read here but not recomputed from it.</p>
      </section>

      <style>{`
        .nv{padding-top:48px;padding-bottom:72px}.nv .an-title{margin-top:10px}
        .nv-lede{margin-top:18px;max-width:660px;font-size:17px;line-height:1.66;color:var(--ink-2)}.nv-meta{margin-top:16px;font-size:12px;color:var(--ink-3);padding-bottom:26px;border-bottom:1px solid var(--rule-strong)}
        .nv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px;margin-top:34px;align-items:start}.nv-card{display:flex;flex-direction:column;background:var(--paper-raised);border:1px solid var(--rule);border-top:3px solid var(--signal);border-radius:var(--radius-card);padding:22px 24px 20px;box-shadow:var(--shadow-card)}.nv-card.is-null{border-top-color:var(--null)}.nv-card.is-contradicted{border-top-color:var(--reject)}
        .nv-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.nv-n{font-size:12px;color:var(--ink-3)}.nv-verdict{display:inline-flex;align-items:center;gap:7px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);border:1px solid var(--rule-strong);border-radius:var(--radius-chip);padding:3px 9px}
        .nv-name{font-weight:500;font-size:25px;letter-spacing:-.01em;margin-top:12px;line-height:1.2}.nv-abbrev{font-size:13px;color:var(--ink-3);letter-spacing:.06em;margin-left:6px}.nv-figure{margin-top:18px;padding-top:16px;border-top:1px solid var(--rule)}.nv-value{font-family:var(--font-display);font-weight:500;font-size:clamp(2.4rem,5.5vw,3.6rem);line-height:.98;letter-spacing:-.03em;color:var(--ink)}.nv-value.is-long{font-size:clamp(1.4rem,2.6vw,1.9rem);line-height:1.15;letter-spacing:-.01em}.nv-unit{margin-top:6px;font-size:13.5px;color:var(--ink-2)}.nv-denominator,.nv-interval{margin-top:7px;font-size:11.5px;line-height:1.5;color:var(--ink-3)}.nv-interval{color:var(--ink-2)}
        .nv-result{margin-top:16px;font-size:13.5px;line-height:1.58;color:var(--ink-2)}.nv-limit{margin-top:12px;background:var(--paper-tint);border-left:2px solid var(--rule-strong);border-radius:0 8px 8px 0;padding:10px 12px;font-size:12.5px;line-height:1.55;color:var(--ink-2)}.nv-limit span{display:block;margin-bottom:3px;font-family:var(--font-mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}.nv-foot{margin-top:auto;padding-top:14px}.nv summary{color:var(--accent);font-size:13.5px;cursor:pointer}.nv-src a{display:block;width:fit-content;max-width:100%}.nv-src{font-size:11px;line-height:1.7;color:var(--ink-3);word-break:break-all}.nv-asof{color:var(--ink-3)}.nv-link{display:inline-flex;align-items:center;min-height:24px;margin-top:12px;font-size:13.5px;font-weight:600;color:var(--accent)}
        .nv-gate{margin-top:64px;padding-top:40px;border-top:1px solid var(--rule-strong);max-width:760px}.nv-h2{font-weight:500;font-size:clamp(1.6rem,3vw,2.1rem);letter-spacing:-.015em;margin-top:10px}.nv-cards-title{margin-top:56px;scroll-margin-top:100px}.nv-steps{list-style:none;margin-top:26px}.nv-steps li{padding:18px 0;border-top:1px solid var(--rule)}.nv-step-t{font-size:15px;font-weight:700;color:var(--ink)}.nv-steps p{margin-top:5px;font-size:14.5px;line-height:1.6;color:var(--ink-2)}.nv-close{margin-top:26px;font-size:15px;line-height:1.65;color:var(--ink-2);border-left:2px solid var(--signal);padding-left:16px}
        /* a card left alone in the last row takes the whole row, with its text in the second column */
        @media(min-width:861px){.nv-card:last-child:nth-child(odd){grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:50px}.nv-card:last-child:nth-child(odd) :is(.nv-top,.nv-name){grid-column:1/-1}.nv-card:last-child:nth-child(odd) .nv-result{grid-column:1;grid-row:3}.nv-card:last-child:nth-child(odd) .nv-figure{grid-column:1;grid-row:4}.nv-card:last-child:nth-child(odd) .nv-foot{grid-column:1;grid-row:5}.nv-card:last-child:nth-child(odd) .nv-figure~.nv-result{grid-column:2;grid-row:3/span 2}.nv-card:last-child:nth-child(odd) .nv-limit{grid-column:2;grid-row:5;align-self:start}}
        @media(max-width:860px){.nv-grid{grid-template-columns:minmax(0,1fr)}}@media(max-width:600px){.nv{padding-top:32px;padding-bottom:48px}.nv summary{padding:12px 0}.nv-card{padding:18px 16px}.nv-meta{font-size:11px}}
      `}</style>
    </div>
  );
}
