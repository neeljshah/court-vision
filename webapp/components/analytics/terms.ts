// terms.ts -- the ten glossary terms that appear on the most analytics pages, counted over the text
// of the built papers, findings, modules and index pages on 2026-12-30. "Snapshot" is also common
// there, but in its everyday sense, not the glossary's, so it is left out. Texts are copied verbatim
// from docs/GLOSSARY.md without its ** marks (terms.test.ts compares them); the first sentence only for
// calibration. Four entries come from the shared evidence kit, which has its own copy test.
import { GLOSSARY } from "@/components/evidence/glossary";

export const TERMS: ReadonlyArray<{ term: string; text: string; match: RegExp }> = [
  { term: "Calibration", text: "whether predicted probabilities match observed frequencies (of events you call 60%, ~60% happen).", match: /\bcalibrat/i },
  { ...GLOSSARY.brier, match: /\bBrier\b/ },
  { term: "Atlas", text: "a deep descriptive + correlation table of a player/team dimension (usage role, pace fit, matchup splits, clutch shape, ...). The private layer has 48 section builders (30 player + 18 team); the published atlas cards are a separate set.", match: /\batlas\b/i },
  { term: "Multi-corpus / replication", text: "a result must hold on >=2 independent data sets; a single good fold is treated as a probable artifact.", match: /\breplicat/i },
  { term: "Empirical-Bayes shrinkage", text: "pulling a noisy per-player rate toward a role/archetype prior in proportion to how little data the player has.", match: /empirical[- ]bayes|\bshr[iu]nk/i },
  { ...GLOSSARY["devigged-close"], match: /\bdevig/i },
  { term: "OOS (out-of-sample)", text: "measured on data not used to fit the model.", match: /\bOOS\b|out-of-sample|held[- ]out/i },
  { ...GLOSSARY["calibration-vs-resolution"], match: /\bMurphy\b|\bresolution\b/i },
  { term: "ECE (Expected Calibration Error)", text: "average gap between predicted and observed probability across bins (lower = better calibrated).", match: /\bECE\b|expected calibration error/i },
  { term: "Walk-forward (WF) cross-validation", text: "train on the past, test on the strictly-later future, rolling forward. The realistic test for time-series; avoids the look-ahead bias of random folds.", match: /walk-forward/i },
];

export const termsIn = (text: string) => TERMS.filter((t) => t.match.test(text));
