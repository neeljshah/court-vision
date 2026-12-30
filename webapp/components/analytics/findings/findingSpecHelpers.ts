// findingSpecHelpers.ts -- the shape of a finding spec and the small readers findingSpecs.ts uses.
export type R = Record<string, any>;

export type FindingSpec = {
  title: string;
  /** The three opening sentences: what was asked, what was found (claim), and the limit. */
  asked: string;
  claim: string;
  limit: string;
  /** Distinct games or matches behind the finding; set only when the artifact publishes that count. */
  games?: (a: R) => number;
  /** Showcase artifact id; source + reproduce default from it. */
  artifactId: string;
  source?: string;
  reproduce?: string;
  /** What the printed command does when it cannot rebuild the result from a clone; the default command then runs --check. */
  reproduceNote?: string;
  verdicts?: (a: R) => unknown[];
  n: (a: R) => string;
  interval?: string;
  test: { gate: string; corpora: string | ((a: R) => string); folds: string | ((a: R) => string) };
  replication: string | ((a: R) => string);
  inspector?: { href: string; label: string };
  limitations: [string, string, string, ...string[]];
};

export const fmt = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-US") : String(v ?? "not published"));
export const sum = (xs: unknown[] = []) => xs.reduce<number>((t, x) => t + (typeof x === "number" ? x : 0), 0);
export const claims = (a: R): R[] => ((a.groups ?? a.stories ?? []) as R[]).flatMap((g) => (g.claims ?? []) as R[]);
export const corporaOf = (a: R) => [...new Set(claims(a).map((c) => c.corpus).filter(Boolean))].join("; ") || "not recorded";
export const replicated = (a: R) => {
  const r = claims(a).filter((c) => c.verdict === "REPLICATED").length;
  return r ? `${r} of ${claims(a).length} claims carry REPLICATED (a second season or a separate slice of years); the rest are single corpus.` : "single corpus";
};
export const SINGLE = "single corpus";
/** What one row is in each mlb_shrinkage group (the artifact publishes only the key). */
export const SHRINKAGE_ROWS: Record<string, string> = {
  catcher_ooz: "catcher rows", umpire_ooz: "umpire rows", platoon_vs_lhp: "hitter rows against left-handed pitching",
};
export const CHECKS_FILE = "The source data is not in the public repository. This command checks the published file; it does not rebuild it.";
