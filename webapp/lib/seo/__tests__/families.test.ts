// One test per page family: the title and description come from the page's data, the
// description stays under 160 characters, descriptive exhibits say so, and the canonical is
// the family's trailing-slash URL. Nothing here claims an edge, ROI or profit.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DESCRIPTION_MAX } from "@/lib/seo/meta";
import { claimMeta, entityMeta, explainerMeta, fillMeta, findingPageMeta, gameMeta, moduleMeta, paperMeta, receiptMeta, researchMeta, stubMeta } from "@/lib/seo/families";
import { BANNED_COPY, RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import type { Metadata } from "next";

const ORIGIN = "https://neeljshah.github.io/court-vision";
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/court-vision"));
afterEach(() => vi.unstubAllEnvs());

/** The rails every family shares. */
function rails(m: Metadata, route: string) {
  const d = String(m.description);
  expect(String(m.title).length).toBeGreaterThan(0);
  expect(String(m.title)).not.toBe("CourtVision");
  expect(d.length).toBeGreaterThan(0);
  expect(d.length).toBeLessThan(DESCRIPTION_MAX);
  expect(m.alternates?.canonical).toBe(`${ORIGIN}${route}`);
  expect(m.openGraph).toMatchObject({ url: `${ORIGIN}${route}` });
  expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  for (const t of RETRACTED_TOKENS) expect(d).not.toContain(t);
  expect(d).not.toMatch(BANNED_COPY);
  return d;
}

describe("players", () => {
  it("names the entity, the pack, the sport and the as-of; says descriptive", () => {
    const m = entityMeta({ pack: "nba_players", slug: "lebron_james", name: "LeBron James", packLabel: "NBA players", sport: "NBA", asOf: "2026-07-19T03:41:37+00:00" });
    const d = rails(m, "/analytics/players/nba_players/lebron_james/");
    expect(m.title).toBe("LeBron James -- NBA players");
    expect(d).toContain("Descriptive reference card for LeBron James (NBA players, NBA), not a prediction: ");
    expect(d).toMatch(/As of 2026-07-19\.$/);
  });
});

describe("m (modules)", () => {
  it("leads with the one_line, carries the as-of, and survives a long summary", () => {
    const m = moduleMeta({ id: "blowout_dynamics", title: "Blowout Dynamics", summary: "x ".repeat(200), status: "partial", asOf: "2026-09-17", descriptive: true });
    const d = rails(m, "/analytics/m/blowout_dynamics/");
    expect(m.title).toBe("Blowout Dynamics");
    expect(d.startsWith("Descriptive analytics module: x x")).toBe(true);
    expect(d).toMatch(/\.\.\. As of 2026-09-17\.$/);
  });
  it("an empty one_line still yields a module-specific description", () => {
    const d = rails(moduleMeta({ id: "agent_fleet_history", title: "Agent Fleet History", summary: "", status: "ok", asOf: "2026-07-22" }), "/analytics/m/agent_fleet_history/");
    expect(d).toBe("Agent Fleet History. Analytics module with its measured values, limits and source artifact. As of 2026-07-22.");
    // ten manifest one_lines are just the flag "Descriptive only": that is a label, not a summary
    const f = rails(moduleMeta({ id: "nba_form_curves", title: "NBA Form Curves", summary: "Descriptive only", status: "ok" }), "/analytics/m/nba_form_curves/");
    expect(f).toBe("NBA Form Curves. Descriptive analytics module with its measured values, limits and source artifact.");
  });
});

describe("research", () => {
  it("uses the analysis description, novelty and as-of", () => {
    const d = rails(researchMeta({ id: "soccer-scoring", title: "Soccer scoring", description: "Compares published goals.", novelty: "Derived analysis", asOf: "2026-09-01" }), "/analytics/research/soccer-scoring/");
    expect(d).toBe("Compares published goals. Descriptive derived analysis. As of 2026-09-01.");
  });
});

describe("papers", () => {
  it("excerpts the abstract under the limit and closes with the sport and date", () => {
    const m = paperMeta({ slug: "nba-rest-asymmetry", title: "Rest asymmetry", abstract: "Sentence one. ".repeat(30), date: "2026-09-10", sport: "nba" });
    const d = rails(m, "/analytics/papers/nba-rest-asymmetry/");
    expect(m.title).toBe("Rest asymmetry");
    expect(d).toMatch(/\.\.\. NBA research paper, 2026-09-10\.$/);
    expect(m.openGraph).toMatchObject({ type: "article" });
  });
});

describe("evidence claims", () => {
  it("prefers the lede, names the bucket, and flags a pending claim", () => {
    const m = claimMeta({ slug: "a-claim", title: "A claim -- and its subtitle", lede: "The `lede`, *plain*.", claim: "The teaser.", bucket: "Calibration", status: "MEASURED" });
    const d = rails(m, "/evidence/a-claim/");
    expect(m.title).toBe("A claim -- Evidence");
    expect(d).toBe("The lede, plain. (Calibration.)");
    const p = rails(claimMeta({ slug: "b", title: "B", claim: "Teaser only.", bucket: "", status: "VALIDATION_PENDING" }), "/evidence/b/");
    expect(p).toBe("Validation pending. Teaser only.");
  });
  it("turns links into their text, skips the truth-source pointer, names the topic, and keeps a long title whole", () => {
    const m = claimMeta({ slug: "c", title: "Broadcast Video to Court Coordinates on a Consumer GPU", bucket: "",
      lede: "The single truth-source for any figure is [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md). Every number is in [the artifact](x.json)." });
    expect(rails(m, "/evidence/c/")).toBe("Broadcast Video to Court Coordinates on a Consumer GPU: Every number is in the artifact.");
    expect(m.title).toBe("Broadcast Video to Court Coordinates on a Consumer GPU");
  });
});

describe("paper fills", () => {
  it("decodes the KX game, names side, venue, time and status; canonical is the double-encoded href", () => {
    const param = encodeURIComponent("nba|KXNBAGAME-26OCT08ATLSAS|no|2026-10-09T00:51:29.008426Z|0.23");
    const m = fillMeta({ param, sport: "nba", gameId: "KXNBAGAME-26OCT08ATLSAS", side: "no", ts: "2026-10-09T00:51:29.008426Z", book: "kalshi", marketType: "kalshi_ingame_contract", status: "open", stakeUnits: 0.23 });
    // The sitemap's href: the once-encoded directory name encoded again, dots included (lib/paperLinks).
    const d = rails(m, "/paper/nba%257CKXNBAGAME-26OCT08ATLSAS%257Cno%257C2026-10-09T00%253A51%253A29%2E008426Z%257C0%2E23/");
    expect(m.title).toBe("Paper fill: ATL @ SAS, no, 2026-10-09 00:51:29Z");
    expect(d).toBe("NBA paper fill on ATL @ SAS: side no, in-game contract at kalshi, 2026-10-09 00:51:29Z, 0.23 units, status open. Paper record; paper units only.");
  });
  it("names the game from the matchup when the row's game id is only a number", () => {
    const m = fillMeta({ param: "x", sport: "nba", gameId: "401898392", matchup: "KXNBAGAME-26OCT08BOSCLE", side: "yes" });
    expect(String(m.description)).toContain("NBA paper fill on BOS @ CLE: side yes");
    const n = fillMeta({ param: "x", sport: "nba", gameId: "401898392", matchup: "KXUNKNOWN-1", side: "yes" });
    expect(String(n.description)).toContain("NBA paper fill on 401898392: side yes");
  });
});

describe("receipts", () => {
  it("names the market, checkpoint and packet verdict with its qualifier; no figures", () => {
    const m = receiptMeta({ index: 3, sportMarket: "mlb/moneyline", checkpoint: "pregame", verdict: "MATCHES_CLOSE", src: "scripts/x/last_run_mlb.json" });
    const d = rails(m, "/receipts/3/");
    expect(m.title).toBe("Receipt 3: MLB moneyline at pregame");
    expect(d).toBe("Receipt 3: MLB moneyline, pregame. Verdict MATCHES_CLOSE (underpowered). Descriptive calibration.");
  });

  it("keeps distinct late-inning receipt identities beside the complete provisional qualifier", () => {
    const descriptions = [6, 7, 8].map((inning, offset) => {
      const index = offset + 8;
      const checkpoint = `total_runs|end_inning_${inning}`;
      const d = rails(receiptMeta({ index, sportMarket: "mlb", checkpoint, verdict: "MODEL_SHARPER_PROVISIONAL", src: "scripts/platformkit/benchmarks/crps_market/last_run_ingame_mlb.json" }), `/receipts/${index}/`);
      expect(d).toContain(`Receipt ${index}: MLB, total runs, end inning ${inning}.`);
      expect(receiptMeta({ index, sportMarket: "mlb", checkpoint, verdict: "MODEL_SHARPER_PROVISIONAL" }).title).toBe(`Receipt ${index}: MLB, total runs, end inning ${inning}`);
      expect(d).toContain("MODEL_SHARPER_PROVISIONAL (small-sample retrospective diagnostic)");
      expect(d).toContain("Descriptive calibration.");
      expect(d).not.toContain("...");
      return d;
    });
    expect(new Set(descriptions).size).toBe(3);
  });

  it("keeps the full walk-forward identity and non-packet qualification", () => {
    const d = rails(receiptMeta({ index: 17, sportMarket: "nba/pregame_winprob", checkpoint: "3-fold walk-forward (mean)", verdict: "NO_MARKET_COMPARISON_IN_ARTIFACT" }), "/receipts/17/");
    expect(d).toContain("Receipt 17: NBA pregame winprob, 3-fold walk-forward (mean).");
    expect(d).toContain("Ledger status: no market comparison in artifact (not a packet verdict)");
    expect(d).not.toContain("...");
  });
});

describe("receipts, non-packet ledger status", () => {
  it("never prints verdict for a token outside the packet vocabulary", () => {
    const d = String(receiptMeta({ index: 4, sportMarket: "nba/total", checkpoint: "pregame", verdict: "NO_MARKET_COMPARISON_IN_ARTIFACT" }).description);
    expect(d).toContain("Ledger status: no market comparison in artifact (not a packet verdict)");
    expect(d).not.toMatch(/verdict no market/i);
  });
});

describe("games", () => {
  it("uses slate team names when present, else decodes the id", () => {
    const m = gameMeta({ sport: "mlb", gameId: "401816143", home: "Philadelphia Phillies", away: "New York Mets", tipoff: "2026-07-16T23:00Z", asOf: "2026-07-16T01:45:31Z" });
    const d = rails(m, "/games/mlb/401816143/");
    expect(m.title).toBe("New York Mets @ Philadelphia Phillies -- MLB game");
    expect(d).toBe("New York Mets @ Philadelphia Phillies, MLB on 2026-07-16: pregame probability and market surface. Paper units only. As of 2026-07-16.");
    // A four-letter KX team blob is ambiguous, so lib/betdesc keeps it raw rather than guess.
    expect(gameMeta({ sport: "mlb", gameId: "KXMLBGAME-26JUL181610SDKC" }).title).toBe("SDKC -- MLB game");
    expect(gameMeta({ sport: "mlb", gameId: "KXMLBGAME-26JUL181510CINCOL" }).title).toBe("CIN @ COL -- MLB game");
  });
});

describe("explainers", () => {
  it("title from the essay, description from its dek", () => {
    const m = explainerMeta({ slug: "what-calibration-means", title: "What calibration means", dek: "A reliability diagram, read slowly." });
    expect(rails(m, "/analytics/explainers/what-calibration-means/")).toBe("Explainer: A reliability diagram, read slowly.");
  });
});

describe("findings", () => {
  it("a finding with packet verdicts names them; one without says descriptive", () => {
    const v = findingPageMeta({ slug: "x", title: "X", dek: "The dek.", verdicts: ["TRAILS_CLOSE", "MATCHES_CLOSE"], asOf: "2026-09-16" });
    expect(rails(v, "/analytics/findings/x/")).toBe("The dek. Verdict: TRAILS_CLOSE, MATCHES_CLOSE (underpowered). As of 2026-09-16.");
    const d = findingPageMeta({ slug: "shrinkage", title: "When the leaderboard regresses", dek: "Published empirical-Bayes movement.", verdicts: [], asOf: null },
      { openGraph: { images: [{ url: "/brand/og-finding-shrinkage.png" }] }, twitter: { images: ["/brand/og-finding-shrinkage.png"] } });
    expect(rails(d, "/analytics/findings/shrinkage/")).toBe("Published empirical-Bayes movement. Descriptive exhibit; no packet verdict.");
    expect(d.openGraph).toMatchObject({ images: [{ url: "/brand/og-finding-shrinkage.png" }] });
  });
});

describe("redirect stubs", () => {
  it("noindex, canonical on the destination, a description naming the retired path", () => {
    const m = stubMeta("/today/", "/desk/", "Desk");
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(m.alternates?.canonical).toBe(`${ORIGIN}/desk/`);
    expect(m.description).toBe("The page /today/ moved to Desk (/desk/).");
  });
});
