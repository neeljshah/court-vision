// paperOpenings.ts -- the three opening sentences of each paper, keyed by slug. DATA module.
// Written from the paper's own abstract and first limitation. No figure is typed here: the
// abstract below the opening carries the numbers and names their files (components/analytics/openings.test.tsx).
import type { Opening } from "@/components/analytics/OpeningLines";

export const PAPER_OPENINGS: Record<string, Opening> = {
  "age-and-production-lightly": {
    asked: "Can an NBA aging curve be built from the data I have?",
    found: "No: no age or birthdate column was found, so no curve was computed.",
    limit: "The search covered one folder of data files, and it says nothing about how players really age.",
  },
  "brier-decomposition-reliability-resolution": {
    asked: "What is the in-game Brier score made of, and do its published parts add back up to it?",
    found: "In both sports the model scored worse than the market; the parts add up almost exactly in baseball and less well in soccer, mostly because a draw is scored as a half.",
    limit: "Only baseball and international soccer match winners are covered, and the soccer sample is small.",
  },
  "calibration-over-time-and-market-type": {
    asked: "Does in-game calibration hold steady from month to month and across market types?",
    found: "The data cannot settle it: there are two months per sport, and only two market types have outcomes to score against.",
    limit: "Two months are not a trend, no interval is published on the change, and the market scored better wherever the two could be compared.",
  },
  "calibration-reliability-by-sport-and-state": {
    asked: "Where do the model's in-game win probabilities match what happened, and where do they miss?",
    found: "In baseball some of the model's probability ranges clearly miss and none of the market's do; in soccer both miss often, on few games.",
    limit: "More than half of the recorded in-game rows were set aside after a data defect, so this describes a smaller set of games.",
  },
  "catchers-umpires-and-hard-contact-mlb": {
    asked: "What do three published baseball leaderboards on catchers, umpires and hard contact measure?",
    found: "They rank what was recorded, from out-of-zone strikes to exit speed, and the umpire rate was rejected as a way to forecast game totals.",
    limit: "Batters' swings, teammates, opponents and seasons are mixed in, so none of them measures the skill of one catcher, umpire or batter.",
  },
  "closing-reference-movement-measured": {
    asked: "How do the market prices I compare against move, before and during games?",
    found: "In baseball the in-game market price said more about the result than a simple score-only model at every checkpoint measured.",
    limit: "Part of the market's lead may be the weakness of that one model, and no cause is given for any movement.",
  },
  "comebacks-by-deficit-and-time": {
    asked: "How often does an NBA team that is behind go on to win, by size of deficit and time left?",
    found: "Larger deficits and less time left both go with fewer recorded comebacks.",
    limit: "Rates count recorded moments rather than games, and the last two minutes and overtime are under review because they include moments after the final buzzer.",
  },
  "count-state-and-next-pitch-mlb": {
    asked: "How does the ball-strike count change the pitch that comes next?",
    found: "The mix of pitch types differs by count, and four-seam fastballs are less common when the pitcher is ahead than on three-ball counts.",
    limit: "This is a league average for one season, not a description or a forecast of any one pitcher.",
  },
  "form-curves-and-consistency-nba": {
    asked: "What do rolling averages of NBA box-score production show about form and consistency?",
    found: "They show large rises and falls for some players over three seasons, and steady output for others.",
    limit: "None of the measures forecasts anything, and the listed players were picked because their change was large.",
  },
  "halftime-margins-and-the-second-half-nba": {
    asked: "Does an NBA team's halftime margin say anything about its second half?",
    found: "Teams that led at halftime won the second half by a little on average, but the sample is too small to establish the pattern.",
    limit: "No single team has enough games to be read at all, and only the score is used, not lineups or pace.",
  },
  "home-and-away-taken-apart": {
    asked: "Which parts of an NBA box score differ between home and away games?",
    found: "Most differences are small averages across all player-games, and among the counting statistics the largest relative gap is in blocks.",
    limit: "The averages are not adjusted for minutes, pace, opponent or rest, so they do not isolate the effect of the venue.",
  },
  "how-accurate-is-the-reference-forecast": {
    asked: "How good are the closing prices that every forecast on this site is compared with?",
    found: "Prices from different sources score almost the same, and of the two sports checked a mild favorite-longshot pattern shows up in tennis but not in baseball.",
    limit: "No interval is published on the gaps between sources, and the evidence on prices improving toward the start is thin and mixed.",
  },
  "how-proposed-signals-survive-testing": {
    asked: "What happens to the ideas I test?",
    found: "Fewer than half of the idea families ended as verified; the rest came back null, could not be tested, were provisional or were withdrawn.",
    limit: "This is one dated copy of the test record, and the number that survive depends on where the line between verdicts is drawn.",
  },
  "how-to-read-a-courtvision-paper": {
    asked: "What does each paper here promise, and how can a reader check it?",
    found: "Each one asks one question, names the file behind every number, puts the sample beside each rate, and says what it does not show.",
    limit: "The two examples used here share the same games, so they do not confirm each other.",
  },
  "how-unequal-are-the-leagues": {
    asked: "How evenly are wins spread across NBA teams, season by season?",
    found: "By the Gini coefficient, wins were most evenly spread in the first of three seasons and least evenly in the last, while the standard deviation of win rates was smallest in the second.",
    limit: "The last season is only partly covered, and no other league is measured the same way.",
  },
  "lasting-leads-mlb-soccer": {
    asked: "In how many games did the margin reach a given size and stay there to the end, and when did that stretch begin?",
    found: "In most of the baseball games recorded the margin reached two runs and stayed there, and that stretch typically began in the middle innings.",
    limit: "The end means the last score recorded, not a checked final score, and the soccer sample is small.",
  },
  "lineups-on-off-and-the-active-missed-proxy": {
    asked: "What can NBA lineup and on/off numbers say about a player or a five-man unit?",
    found: "They describe how teams scored with certain players on the floor, and the rankings change from season to season.",
    limit: "Teammates, opponents and one-sided minutes are mixed into every number, so none of them isolates one player.",
  },
  "nba-rest-asymmetry": {
    asked: "Does being better rested than the opponent matter in the NBA, and does the market already know it?",
    found: "Home teams won more often the better rested they were, but only the longest rest advantage stands clear of equal rest, and no miss by the market was measured.",
    limit: "The pattern is close to absent in the latest season, which is the only one the market check covers, so that check says little.",
  },
  "pace-star-removal-and-momentum-nba": {
    asked: "What do three NBA measures say about pace, losing a star, and momentum?",
    found: "Changing the pace barely moves a favorite's modeled chance, removing a top on/off player moves it much more, and the momentum tests are mixed.",
    limit: "The first two are outputs of simple models with stated assumptions, not measured effects.",
  },
  "pitch-velocity-shape-by-type": {
    asked: "How are pitch speeds spread within each pitch type?",
    found: "Pitch types differ in how widely their speeds are spread, not only in their typical speed.",
    limit: "This is one season for the whole league, with all pitchers combined.",
  },
  "repeated-observations-and-effective-support": {
    asked: "How many separate games sit behind a table that counts thousands of in-game rows?",
    found: "Far fewer than the row counts suggest, because each row is close to the one before it in the same game.",
    limit: "The ledger of effective sample sizes was computed before a data correction and has not been recomputed.",
  },
  "rest-load-and-outcomes-nba": {
    asked: "What do two published measures say about rest and player absence in the NBA?",
    found: "Teams on no rest had a lower average scoring margin than rested teams, and two ways of naming a team's most important player rarely agree.",
    limit: "The published fatigue figure used the wrong unit and is under review, and neither measure shows a cause.",
  },
  "sample-size-and-rate-leaderboards-mlb": {
    asked: "How much does a baseball leaderboard change once small samples are taken into account?",
    found: "Rates built on few events are pulled hardest toward the average, and some leaders drop down the list.",
    limit: "The adjustment is estimated from the same players it adjusts, and it does not forecast any future rate.",
  },
  "starter-rest-and-the-reference-forecast-mlb": {
    asked: "Does the number of days a starting pitcher has rested change how often his team wins?",
    found: "No difference clear of zero was measured, either in win rate or against the closing market forecast.",
    limit: "The data can rule out a large effect but not a small one, and starts on very short rest are few.",
  },
  "surface-transfer-and-form-stability": {
    asked: "How much of a tennis player's record on one surface, or a soccer team's recent form, carries over?",
    found: "The paper lists the gaps between surfaces and between windows, but the data cannot yet say whether they last.",
    limit: "Opponent strength is not controlled, and nothing here tests whether a gap persists.",
  },
  "tennis-forecasts-held-to-the-reference": {
    asked: "Do two of my own tennis models improve on simpler versions, and do common tennis beliefs hold up?",
    found: "The fuller pregame model scored better than the simple one on tennis it had not seen, the in-game one did not, and several beliefs came back null.",
    limit: "Neither comparison is against the market, so this says nothing about the closing price.",
  },
  "the-graveyard-what-null-results-teach": {
    asked: "What do the ideas that failed look like when they are counted beside the ones that held?",
    found: "Null results outnumber confirmed ones about two to one, and most recorded rejections come from one bulk re-check.",
    limit: "The reasons for rejection were sorted by a text rule, not by hand.",
  },
  "what-carries-across-sports": {
    asked: "Can the same forecast score be compared from one sport to another?",
    found: "Only two of the five sport and market pairs can be compared, and in both of them the market scored better than the model.",
    limit: "Two sports are too few to call it a pattern, and the other pairs use a different kind of score.",
  },
  "where-forecast-errors-live": {
    asked: "In which parts of a game do the forecast errors pile up?",
    found: "In both sports the largest share of error sits where there are the most rows; in soccer that group is also badly calibrated.",
    limit: "More than half of the recorded in-game rows were set aside after a data defect, so this describes a smaller set of games.",
  },
};
