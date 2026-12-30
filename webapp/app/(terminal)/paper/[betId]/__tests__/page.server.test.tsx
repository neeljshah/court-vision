// page.server.test.tsx -- the server page seeds the client with the page's OWN baked fill
// in snapshot mode, so the FIRST render (what the static export bakes into the HTML) carries
// the fill's as-of date, contracts, probability and status plus the PAPER ONLY banner, never
// "not stated" or "loading". A live build seeds nothing; an id outside the baked trail seeds
// nothing; the seed is a one-row trail that invents no value.
// Per-file vitest test (never the full suite).

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import trail from "@/public/demo-data/api_paper_trail_limit_400.json";
import { api, type PaperTrailRow } from "@/lib/p5api";
import { fillParam, fillSeedTrail } from "@/components/paper_pm/paperIds";
import { bakedFillSeed } from "@/components/paper_pm/bakedFillParams.server";
import BetDetailPage, { generateMetadata } from "../page";
import { fillTitle } from "../fillTitle";

const mode = vi.hoisted(() => ({ snapshot: true, betId: "" }));
vi.mock("@/lib/fetchHonest", async (orig) => ({
  ...(await orig<typeof import("@/lib/fetchHonest")>()),
  get isSnapshotMode() { return mode.snapshot; },
}));
// jsdom has no app router: the client reads the same param the server page received.
vi.mock("next/navigation", () => ({ useParams: () => ({ betId: mode.betId }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, prefetch: _prefetch, ...rest }: {
    href: string; children: React.ReactNode; prefetch?: boolean;
  }) => <a href={href} {...rest}>{children}</a>,
}));

afterEach(() => { cleanup(); vi.restoreAllMocks(); mode.snapshot = true; });

const baked = trail as unknown as { as_of: string; trail: PaperTrailRow[] };
const first = baked.trail[0];
/** A fetch that never settles: the assertions are about the first render only. */
const pending = () => new Promise<never>(() => { /* never resolves */ });
const prob = (p: number | null | undefined) => (p != null ? `${(p * 100).toFixed(1)}%` : "--");

describe("bakedFillSeed", () => {
  it("resolves every baked fill by its exported param, with the export's own as_of", () => {
    expect(baked.trail.length).toBeGreaterThan(0);
    for (const row of baked.trail) {
      const seed = bakedFillSeed(fillParam(row));
      expect(seed?.row).toEqual(row);
      expect(seed?.asOf).toBe(baked.as_of);
    }
    // The param may reach the page with one more layer encoded, or fully decoded.
    expect(bakedFillSeed(encodeURIComponent(fillParam(first)))?.row).toEqual(first);
    expect(bakedFillSeed(decodeURIComponent(fillParam(first)))?.row).toEqual(first);
  });

  it("seeds nothing for an unknown id or an absent/unparsable file, and no as_of when the export states none", () => {
    expect(bakedFillSeed(encodeURIComponent(`${first.sport}|${first.game_id}|nope`))).toBeUndefined();
    expect(bakedFillSeed(fillParam(first), join(tmpdir(), "no-such-trail.json"))).toBeUndefined();
    const dir = mkdtempSync(join(tmpdir(), "paper-fill-"));
    try {
      const file = join(dir, "trail.json");
      writeFileSync(file, JSON.stringify({ status: "ok", count: 1, trail: [first] }));
      expect(bakedFillSeed(fillParam(first), file)).toEqual({ row: first, asOf: null });
      writeFileSync(file, "{ not json");
      expect(bakedFillSeed(fillParam(first), file)).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fillSeedTrail is a one-row trail that carries as_of only when the export states one", () => {
    expect(fillSeedTrail({ row: first, asOf: "2026-10-09T06:00:00Z" }))
      .toEqual({ status: "ok", count: 1, trail: [first], as_of: "2026-10-09T06:00:00Z" });
    expect(fillSeedTrail({ row: first, asOf: null })).toEqual({ status: "ok", count: 1, trail: [first] });
  });
});

describe("BetDetailPage (server) first render", () => {
  it("shows the baked as-of, contracts, probability, status and the PAPER ONLY banner before any client fetch", () => {
    vi.spyOn(api, "getPaperTrail").mockReturnValue(pending());
    mode.betId = fillParam(first);
    render(<BetDetailPage params={{ betId: fillParam(first) }} />);

    const badge = screen.getByTestId("bet-detail-last-updated");
    expect(badge).toHaveTextContent(`Archived fill. Data as of ${baked.as_of.slice(0, 10)}.`);
    expect(badge).not.toHaveAttribute("aria-label");
    expect(screen.queryByText("loading...")).not.toBeInTheDocument();
    expect(screen.queryByText(/trade not found/)).not.toBeInTheDocument();
    expect(screen.getByTestId("detail-units")).toHaveTextContent(`${(first.stake_units as number).toFixed(2)}u`);
    expect(screen.getByTestId("detail-model-prob")).toHaveTextContent(prob(first.model_prob));
    expect(screen.getByTestId("detail-line")).toHaveTextContent((first.taken_decimal as number).toFixed(2));
    expect(screen.getByTestId("detail-result")).toHaveTextContent(first.status === "open" || !first.graded ? "pending" : /win|loss|void/);
    expect(screen.getByTestId("detail-selection")).toBeInTheDocument();
    expect(screen.getByTestId("detail-market-ticker").textContent).toBe(first.matchup);
    expect(screen.getByTestId("fill-title").textContent).toBe(fillTitle(first));
    expect(screen.getByTestId("fill-raw-key").textContent).toContain(`${first.sport}|${first.game_id}|`);
    const banner = screen.getByTestId("real-money-deny-banner");
    expect(banner).toHaveTextContent("PAPER ONLY");
    expect(banner).toHaveAttribute("role", "alert");
    expect(document.body.textContent).not.toMatch(/\$\s*\d/);
    expect(screen.getByTestId("fill-plain")).toHaveTextContent(`filled on ${first.ts.slice(0, 10)}`);
    expect(screen.queryByTestId("decision-trail")).toBeNull();
  });

  it("seeds nothing on a live (non-snapshot) build: the client loads as before, banner still shown", () => {
    mode.snapshot = false;
    vi.spyOn(api, "getPaperTrail").mockReturnValue(pending());
    mode.betId = fillParam(first);
    render(<BetDetailPage params={{ betId: fillParam(first) }} />);
    expect(screen.getByTestId("bet-detail-last-updated")).toHaveTextContent("checking");
    expect(screen.getByText("loading...")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Paper fill"]);
    expect(screen.getByTestId("real-money-deny-banner")).toHaveTextContent("PAPER ONLY");
  });

  it("seeds nothing for an id outside the baked trail (the export never writes such a page)", () => {
    vi.spyOn(api, "getPaperTrail").mockReturnValue(pending());
    const unknown = encodeURIComponent("nba|KXNBAGAME-NONE|no|2026-10-09T00:00:00Z|1");
    mode.betId = unknown;
    render(<BetDetailPage params={{ betId: unknown }} />);
    expect(screen.getByTestId("bet-detail-last-updated")).toHaveTextContent("Data as of date unavailable.");
    expect(screen.getByText("loading...")).toBeInTheDocument();
  });
});

describe("fill title", () => {
  it("derives Paper fill: <sport> <game>, <ticker side> <side> <date> <time> UTC, <units> units from the row, for metadata and header alike", () => {
    expect(fillTitle({ sport: "nba", game_id: "KXNBAGAME-26OCT08ATLSAS", matchup: "", side: "no", ts: "2026-10-09T00:51:29Z", stake_units: 0.23 }))
      .toBe("Paper fill: NBA ATL @ SAS NO 2026-10-09 00:51:29 UTC, 0.23 units");
    // A numeric game id gives way to the game its ticker names; a contract other than the winner is named.
    expect(fillTitle({ sport: "nba", game_id: "401898392", matchup: "KXNBAGAME-26OCT08BOSCLE-CLE", side: "yes", ts: "2026-10-08T23:53:09Z", stake_units: 1 }))
      .toBe("Paper fill: NBA BOS @ CLE, CLE YES 2026-10-08 23:53:09 UTC, 1 units");
    expect(fillTitle({ sport: "nba", game_id: "KXNBASPREAD-26OCT07MININD", matchup: "KXNBASPREAD-26OCT07MININD-MIN4", side: "yes", ts: "2026-10-08T01:12:52Z", stake_units: 1 }))
      .toBe("Paper fill: NBA MIN @ IND spread, MIN4 YES 2026-10-08 01:12:52 UTC, 1 units");
    const titles = baked.trail.map(fillTitle);
    expect(new Set(titles).size).toBe(titles.length);
    // No fill description is cut before its settled status.
    for (const row of baked.trail) expect(generateMetadata({ params: { betId: fillParam(row) } }).description).toContain(`status ${row.status}.`);
    expect(generateMetadata({ params: { betId: fillParam(first) } }).title).toBe(fillTitle(first));
  });
});
