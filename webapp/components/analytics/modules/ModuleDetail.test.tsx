import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModuleDetail } from "./ModuleDetail";
import type { Mod, Out } from "@/app/(analytics)/analytics/m/[id]/page";
import statcast from "@/public/data/showcase/statcast_showcase.json";
import teamStates from "@/public/data/showcase/ctx_team_states.json";
import siteManifest from "@/public/data/showcase/site_manifest.json";

const mod: Mod = { id: "blowout_dynamics", title: "Blowout dynamics", one_line: "When a lead becomes permanent.", out_path: "blowout_dynamics.json", chart_path: "blowout_dynamics.png", status: "published", as_of: "2026-09-01" };
const out: Out = { descriptive_only: true };
const statcastMod: Mod = { id: "statcast_showcase", title: "Statcast Showcase", out_path: "scripts/platformkit/analytics_showcase/out/statcast_showcase.json", chart_path: "docs/img/statcast_showcase.png", status: "ok", as_of: null as unknown as string };
function caption() { return document.querySelector("figure figcaption"); }

describe("ModuleDetail", () => {
  it("replaces the fatigue chart and copied effect receipts with schedule frequencies", () => {
    const fatigue = { ...mod, id: "novel_schedule_fatigue_tax", title: "Schedule Fatigue Tax", one_line: "DEN -0.38 ORtg", chart_path: "novel_schedule_fatigue_tax.png", out_path: "novel_schedule_fatigue_tax.json" };
    const artifact = { results: [{ team: "DEN", season: "2025-26", b2b_games: 17, b2b_freq: .218, sft_credible_pts_per100_ortg: -.3771 }] };
    const insight = { title: "Fatigue -0.38 ORtg", headline_insight: "Anchor -1.73 ORtg", how_to_read: "Tax -0.38", what_it_means: "Effect -0.38", caveat: "Raw -1.73", cited: [{ field: "sft_credible_pts_per100_ortg", value: -.3771, path: "novel_schedule_fatigue_tax.json" }] };
    render(<ModuleDetail mod={fatigue} out={artifact} subtitle="Tax -0.38" insight={insight} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Back-to-back schedule frequency");
    expect(screen.queryByRole("img", { name: /fatigue.*chart/i })).not.toBeInTheDocument();
    const table = screen.getByTestId("published-data-figure");
    expect(table).toHaveTextContent("DEN");
    expect(table).toHaveTextContent("0.218");
    expect(table).not.toHaveTextContent(/-0\.3771|-1\.73/);
    expect(screen.queryByRole("table", { name: "Published module receipts" })).not.toBeInTheDocument();
    expect(screen.getByText(/Historical source artifact:/)).toContainHTML("download");
    expect(screen.queryByText(/Anchor -1\.73|Effect -0\.38|Raw -1\.73/)).not.toBeInTheDocument();
  });
  it("keeps every line-movement feed and separates a coverage gap from a measured zero", () => {
    const movement = { ...mod, id: "micro_absorption", chart_path: "micro_absorption.png" };
    const feed = (n: number) => ({ status: "ok", n_series_used: 5, n_move_pairs: 9, final_hour_movement_share: 0, move_by_bucket: { "0-1h": { n } } });
    const sports = { ...Object.fromEntries(["a", "b", "c", "d", "e"].map(id => [id, feed(3)])), soccer: feed(0), kbo: { status: "insufficient_data" }, npb: { status: "insufficient_data" } };
    render(<ModuleDetail mod={movement} out={{ sports }} subtitle="Published." insight={null} />);
    const table = within(screen.getByTestId("published-data-figure"));
    expect(table.getByText("All 8 feeds")).toBeVisible();
    const rows = table.getAllByRole("row").slice(1).map(row => row.textContent);
    expect(rows).toEqual([...["a", "b", "c", "d", "e"].map(id => `${id}ok590`), "soccerok59Unavailable (no final-hour pairs)", "kboinsufficient_data---", "npbinsufficient_data---"]);
  });

  it.each([
    ["pitch_sequencing", { n_transitions: 512289, by_class: [{ class: "all", n_in_matrix: 489035 }] }, "512,289 transitions overall, 489,035 in the all-count matrix"],
    ["mlb_velo_bands", { n_analyzed: 690490, n_pitches_raw: 693037 }, "690,490 pitches analyzed of 693,037 raw"],
  ])("states the published sample size of %s", (id, artifact, text) => {
    render(<ModuleDetail mod={{ ...mod, id }} out={artifact} subtitle="Published." insight={null} />);
    expect(screen.getByText(text, { exact: false })).toBeInTheDocument();
  });

  it("places authored guidance directly below the chart figure", () => {
    render(<ModuleDetail mod={mod} out={out} subtitle="When a lead becomes permanent." insight={{ how_to_read: "For each (sport, threshold), decided_frac_of_games is how often that gap ever became permanent and decided_clock_median is the typical clinch time; cells below the game floor are masked.", cited: [{ field: "games", value: 20, path: mod.out_path }] }} />);
    const figure = screen.getByRole("img", { name: "Blowout dynamics chart" }).closest("figure");
    const guide = screen.getByRole("heading", { name: "How to read this figure" }).closest("section");
    expect(figure?.compareDocumentPosition(guide!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(guide).toHaveTextContent("decided_frac_of_games");
    expect(guide).toHaveTextContent("decided_clock_median");
  });

  it("does not invent a reading guide", () => {
    render(<ModuleDetail mod={mod} out={out} subtitle="When a lead becomes permanent." insight={null} />);
    expect(screen.queryByRole("heading", { name: "How to read this figure" })).not.toBeInTheDocument();
  });

  it("uses plain language when a published source has no chart", () => {
    const { rerender } = render(<ModuleDetail mod={{ ...mod, id: "bookmaker_accuracy", chart_path: undefined }} out={out} subtitle="When a lead becomes permanent." insight={null} />);
    expect(screen.getByText("This source has no summary table on this page. Its measurements are in the source file linked under Receipts.")).toBeInTheDocument();
    rerender(<ModuleDetail mod={{ ...mod, id: "bookmaker_accuracy", chart_path: undefined }} out={out} subtitle="When a lead becomes permanent." insight={{ cited: [{ field: "games", value: 0.09204799999999999, path: mod.out_path }] }} />);
    expect(screen.getByText("Its cited measurements appear below.")).toBeInTheDocument();
    expect(within(screen.getByRole("table", { name: "Published module receipts" })).getByText("0.092048")).toBeInTheDocument();
  });

  it("states when a module date is not published", () => {
    render(<ModuleDetail mod={{ ...mod, as_of: null as unknown as string }} out={out} subtitle="When a lead becomes permanent." insight={null} />);
    expect(screen.getAllByText(/date not published/i).length).toBeGreaterThan(0);
  });

  it("preserves module source dates and labelled coverage in figures and Scout receipts", () => {
    const insight = { cited: [{ field: "games", value: 20, path: mod.out_path }] };
    const { rerender } = render(<ModuleDetail mod={mod} out={{ ...out, as_of: mod.as_of }} subtitle="Published measurements." insight={insight} />);
    expect(screen.getByRole("button", { name: /Source as of 2026-09-01/ })).toBeInTheDocument();
    expect(screen.getByText("Source as of 2026-09-01", { selector: "figcaption span" })).toBeInTheDocument();
    rerender(<ModuleDetail mod={{ ...mod, as_of: "2025-26 regular season (through 2026-04-12)" }} out={out} subtitle="Published measurements." insight={insight} />);
    expect(screen.getByRole("button", { name: /Observation window 2025-26 regular season/ })).toBeInTheDocument();
    expect(screen.getByText("Observation window 2025-26 regular season (through 2026-04-12)", { selector: "figcaption span" })).toBeInTheDocument();
  });

  it("uses artifact fields when the manifest date came from generation", () => {
    const { rerender } = render(<ModuleDetail mod={mod} out={{ generated_at: "2026-09-01" }} subtitle="Published measurements." insight={null} />);
    expect(screen.getByText("Snapshot generated 2026-09-01", { selector: "figcaption span" })).toBeInTheDocument();
    rerender(<ModuleDetail mod={mod} out={{ as_of: "2026-07-19", generated_at: "2026-09-01" }} subtitle="Published measurements." insight={null} />);
    expect(screen.getByText("Source as of 2026-07-19", { selector: "figcaption span" })).toBeInTheDocument();
    expect(screen.queryByText(/Snapshot generated/)).not.toBeInTheDocument();
  });

  it("uses a data figure instead of an unapproved PNG", () => {
    const unsafe = { ...mod, id: "ctx_team_states", title: "Team states", chart_path: "ctx_team_states.png" };
    render(<ModuleDetail mod={unsafe} out={{ teams: [{ team: "ATL", n_games: 2, front_runner_2h_margin: 1, comeback_2h_margin: 8 }] }} subtitle="Published team measurements." insight={null} />);
    expect(screen.getByTestId("published-data-figure")).toHaveTextContent("ATL");
    expect(screen.queryByRole("img", { name: "Team states chart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View full size" })).not.toBeInTheDocument();
  });

  it("shows the league row, not team rows, when every team is below the published floor", () => {
    render(<ModuleDetail mod={{ ...mod, id: "ctx_team_states", title: "Team states", chart_path: "ctx_team_states.png" }} out={teamStates} subtitle="Published team measurements." insight={null} />);
    const table = screen.getByTestId("published-data-figure");
    expect(table).toHaveTextContent("Mean second-half margin when leading at half");
    expect(table).toHaveTextContent(String(teamStates.league_mean_reversion.slope_2h_on_half));
    expect(table).not.toHaveTextContent("ATL");
  });

  it("shows the published team states timestamp as a source date", () => {
    const published = siteManifest.modules.find(item => item.id === "ctx_team_states");
    expect(published?.as_of).toBe(teamStates.as_of);
    const insight = { cited: [{ field: "n_games", value: teamStates.n_games, path: "ctx_team_states.json" }] };
    render(<ModuleDetail mod={published as Mod} out={teamStates} subtitle="Published team measurements." insight={insight} />);
    expect(screen.getByText(/Source as of 2026-05-21/, { selector: ".mv-head .overline" })).toBeInTheDocument();
    expect(screen.getByText("Source as of 2026-05-21", { selector: "figcaption span" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Source as of 2026-05-21/ })).toBeInTheDocument();
    expect(screen.queryByText(/Observation window 2026-05-21 16:05:11/)).not.toBeInTheDocument();
  });

  it("mounts the integrity notice only for affected artifacts", () => {
    const { rerender } = render(<ModuleDetail mod={{ ...mod, id: "state_conditioned_calibration" }} out={out} subtitle="Published state measurements." insight={null} />);
    expect(screen.getAllByRole("note", { name: /^Data integrity/ })[0]).toHaveTextContent("state_conditioned_calibration");
    rerender(<ModuleDetail mod={{ ...mod, id: "novel_rest_asymmetry" }} out={out} subtitle="Rest differential frequencies." insight={null} />);
    expect(screen.queryByRole("note", { name: /^Data integrity/ })).not.toBeInTheDocument();
  });

  it("mounts paper backlinks in the existing related reading area", () => {
    render(<ModuleDetail mod={mod} out={out} subtitle="When a lead becomes permanent." insight={null} />);
    const papers = screen.getAllByRole("link").filter((link) => /\/analytics\/papers\//.test(link.getAttribute("href") || ""));
    expect(papers.length).toBeGreaterThan(0);
  });

  it("labels module tables and keeps the Scout continuation reachable", () => {
    const unsafe = { ...mod, id: "ctx_team_states", title: "Team states", chart_path: "ctx_team_states.png" };
    render(<ModuleDetail mod={unsafe} out={{ teams: [{ team: "ATL", n_games: 2 }] }} subtitle="Published team measurements." insight={{ cited: [{ field: "teams.0.team", value: "ATL", path: "ctx_team_states.json" }] }} />);
    expect(screen.getByRole("region", { name: "Published replacement measurements (scrollable table)" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("region", { name: "Published module receipts (scrollable table)" })).toHaveAttribute("tabindex", "0");
    const receipts = screen.getByRole("table", { name: "Published module receipts" });
    expect(within(receipts).getByRole("rowheader", { name: "teams.0.team" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Continue reading" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ask Scout about this module" }).getAttribute("href")).toMatch(/^\/analytics\/ask\/?\?q=Team%20states$/);
  });

  it("labels the published Statcast figure with its actual pitch corpus count and unknown date", () => {
    render(<ModuleDetail mod={statcastMod} out={statcast} subtitle="Published pitch measurements." insight={null} />);
    expect(caption()).toHaveTextContent("Source corpus: 693,037 pitches (pitch-type mix base; panel samples may differ)");
    expect(caption()).toHaveTextContent("Date not published.");
    expect(caption()).not.toHaveTextContent("n not published");
  });

  it.each([0, 7])("uses the supplied valid Statcast count %s, including zero", (n) => {
    render(<ModuleDetail mod={statcastMod} out={{ ...statcast, n_pitches: n }} subtitle="Published pitch measurements." insight={null} />);
    expect(caption()).toHaveTextContent(`Source corpus: ${n} pitches (pitch-type mix base; panel samples may differ)`);
    expect(caption()).not.toHaveTextContent("693,037 pitches");
  });

  it.each([undefined, null, "693037", NaN, Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    "does not invent a Statcast denominator for invalid n_pitches %s", (n) => {
      render(<ModuleDetail mod={statcastMod} out={{ ...statcast, n_pitches: n }} subtitle="Published pitch measurements." insight={null} />);
      expect(caption()).toHaveTextContent("n not published");
      expect(caption()).not.toHaveTextContent("Source corpus:");
    },
  );

  it("captions a chart with the per-sport counts its artifact publishes", () => {
    render(<ModuleDetail mod={mod} out={{ sports: { mlb: { n_games_raw: 178, n_games_usable: 174 }, soccer_intl: { n_games_usable: 26 }, nba: {} } }} subtitle="Published measurements." insight={null} />);
    expect(caption()).toHaveTextContent("Source counts: MLB: 174 usable games; International soccer: 26 usable games");
    expect(caption()).not.toHaveTextContent("n not published");
  });

  it("points a chart with no cited measurements to its source file", () => {
    render(<ModuleDetail mod={mod} out={out} subtitle="Published measurements." insight={null} />);
    expect(screen.getByRole("img", { name: "Blowout dynamics chart. The values behind it are in the JSON file linked under Receipts." })).toBeInTheDocument();
  });

  it.each(["xsport_structure", "dossier_completeness", "schedule_density", "micro_absorption"])("draws %s beside its picture, or alone when the picture is withheld", (id) => {
    const published = siteManifest.modules.find(item => item.id === id) as Mod;
    const artifact = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${id}.json`), "utf8")) as Out;
    const { container } = render(<ModuleDetail mod={published} out={artifact} subtitle="Published." insight={null} />);
    expect(container.querySelectorAll(`[data-chart="module-${id}"]`)).toHaveLength(1);
    expect(container.querySelectorAll('img[src*="/img/showcase/"]')).toHaveLength(id === "micro_absorption" ? 0 : 1);
  });

  it("keeps the picture alone for a module outside that list", () => {
    const { container } = render(<ModuleDetail mod={mod} out={out} subtitle="Published." insight={null} />);
    expect(container.querySelector("[data-chart]")).toBeNull();
  });

  it("does not infer a pitch denominator for another module", () => {
    render(<ModuleDetail mod={mod} out={{ n_pitches: 693037 }} subtitle="Published measurements." insight={null} />);
    expect(caption()).toHaveTextContent("n not published");
    expect(caption()).not.toHaveTextContent("Source corpus:");
  });
});
