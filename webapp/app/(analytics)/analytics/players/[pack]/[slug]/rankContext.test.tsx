import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EntityPage from "./page";

function rankNote() {
  const text = screen.getByText(/Percentiles (?:are calculated|rank)|Stored percentiles rank/);
  return text as HTMLElement;
}

describe("entity rank context", () => {
  it.each([
    ["nba_teams", "atl", "Seasons covered", [0, 30, 0]],
    ["nba_players", "stephen_curry", "Seasons in corpus", [132, 350, 0]],
    ["tennis", "jannik_sinner_atp", "Grass minus overall win rate, recent", [5, 1, 38]],
    ["mlb_pitch", "0_0", "Balls in count", [0, 3, 9]],
  ] as const)("shows counts for %s/%s using that field's ranking population", (pack, slug, label, counts) => {
    render(<EntityPage params={{ pack, slug }} />);
    const summary = screen.getByText("Counts behind the percentile ranks");
    const panel = summary.closest("details")!;
    expect(panel.open).toBe(false);
    fireEvent.click(summary);
    expect(panel).toHaveTextContent("includes this profile");
    expect(panel).toHaveTextContent("before display rounding");
    const table = within(panel).getByRole("table", { name: "Profiles by published value" });
    const row = within(table).getByRole("row", { name: new RegExp(label) });
    expect(within(row).getAllByRole("cell").map(cell => Number(cell.textContent))).toEqual(counts);
  });

  it("keeps Gobert's published five and shows the separate comparison without 3P%", () => {
    render(<EntityPage params={{ pack: "nba_players", slug: "rudy_gobert" }} />);
    const card = screen.getByRole("heading", { name: "Most similar in this pack" }).parentElement!;
    const details = card.querySelector("details")!;
    expect(details).toBeInTheDocument();
    expect(details.open).toBe(false);
    expect(details.querySelector("summary")).toHaveTextContent("4 of 5 names remain");
    expect(card.querySelector('a[href*="daniel_gafford"]')).toHaveTextContent("0.935");
    fireEvent.click(details.querySelector("summary")!);
    expect(details).toHaveTextContent("482 players");
    expect(details).toHaveTextContent("2026-04-12");
    expect(details).toHaveTextContent("both no attempts and all misses");
    expect(details).toHaveTextContent("8 remaining fields");
    expect(details.querySelector('a[href*="nic_claxton"]')).toHaveTextContent("New");
    expect(details.querySelector('a[href*="daniel_gafford"]')).toBeNull();
    expect(details.querySelector("a[download]")).toHaveAttribute("href", "/data/showcase/atlas_nba_manifest.json");
  });

  it.each([
    ["nba_players", "rudy_gobert"], ["nba_teams", "bos"], ["mlb_batters", "aaron_judge"], ["soccer", "arsenal"],
  ])("links the dated similarity snapshot on %s profiles", (pack, slug) => {
    render(<EntityPage params={{ pack, slug }} />);
    const card = screen.getByRole("heading", { name: "Most similar in this pack" }).parentElement!;
    if (pack !== "nba_players") expect(card.querySelector("details")).toBeNull();
    const receipt = within(card).getByRole("button");
    expect(receipt).toHaveTextContent("Snapshot generated 2026-07-24");
    fireEvent.click(receipt);
    const source = within(card).getByRole("link", { name: /entity_comparables\.json/ });
    expect(source).toHaveAttribute("href", "/data/showcase/entity_comparables.json");
    expect(source).toHaveAttribute("download");
  });

  it.each([
    ["javier_b_ez", "R", "yes"], ["nolan_schanuel", "L", "yes"], ["mart_n_maldonado", "R", "no"],
  ])("reports batting sides from the pitch sample for %s", (slug, side, multiple) => {
    render(<EntityPage params={{ pack: "mlb_batters", slug }} />);
    const grid = within(screen.getByRole("region", { name: "Measurements" }));
    expect(grid.getByText("Most common batting side").nextElementSibling?.firstChild?.textContent).toBe(side);
    const flag = grid.getByText("Multiple batting sides recorded").nextElementSibling!;
    expect(flag.firstChild?.textContent).toBe(multiple);
    expect(flag).toHaveTextContent("One pitch with a second code counts");
    expect(grid.queryByText("Switch hitter")).not.toBeInTheDocument();
    expect(grid.getByText("In-zone share of classified pitches").nextElementSibling).toHaveTextContent("codes 1-9 and 11-14");
    expect(grid.getByText("Most-seen pitch type share").nextElementSibling).toHaveTextContent("all pitches faced");
  });

  it("distinguishes all covered profiles from the consistency list on Durant's badge-only profile", () => {
    render(<EntityPage params={{ pack: "nba_players", slug: "kevin_durant" }} />);
    const section = screen.getByRole("heading", { name: "Also measured elsewhere" }).closest("section")!;
    expect(section).toHaveTextContent("345 of 482 player profiles show at least one finding");
    expect(section).toHaveTextContent("24 of 482 player profiles have a consistency badge");
    expect(section).not.toHaveTextContent("330 of 482");
    expect(section).toHaveTextContent("2023-24, 2024-25, 2025-26");
    expect(within(section).getByRole("link", { name: "Coverage data (JSON)" }))
      .toHaveAttribute("href", "/data/showcase/entity_joins.json");
  });

  it("keeps profiles without linked findings free of coverage claims", () => {
    render(<EntityPage params={{ pack: "nba_players", slug: "aj_green" }} />);
    expect(screen.queryByRole("heading", { name: "Also measured elsewhere" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Coverage data (JSON)" })).not.toBeInTheDocument();
  });

  it.each(["aaron_judge", "mart_n_maldonado"])("defines exit-velocity support separately from wOBA on %s", (slug) => {
    render(<EntityPage params={{ pack: "mlb_batters", slug }} />);
    expect(screen.getByText("Rows with recorded exit velocity", { exact: true })).toBeInTheDocument();
    expect(screen.queryByText("Batted-ball events", { exact: true })).not.toBeInTheDocument();
    const note = screen.getByText(/Sample definition: the count covers rows with recorded exit velocity/);
    expect(note).toHaveTextContent("Official batted-ball events and foul inclusion are not established");
    expect(note).toHaveTextContent("Estimated wOBA on contact uses separately filtered rows; its sample count is not published");
  });

  it("keeps Arsenal's three points averages tied to separate ten-match windows", () => {
    render(<EntityPage params={{ pack: "soccer", slug: "arsenal" }} />);
    const grid = within(screen.getByRole("region", { name: "Measurements" }));
    for (const [label, value] of [
      ["Points per game, prior 10 overall", "2.4"],
      ["Points per game, prior 10 at home", "2.2"],
      ["Points per game, prior 10 away", "2.1"],
      ["Clean-sheet rate, prior 10 overall", "60.0%"],
      ["Clean-sheet rate, prior 10 at home", "60.0%"],
      ["Clean-sheet rate, prior 10 away", "50.0%"],
      ["Clean-sheet rate, same season", "51.3%"],
    ]) {
      expect(grid.getByText(label).nextElementSibling).toHaveTextContent(value);
    }
    const context = screen.getByText(/excludes each club's latest recorded match/i);
    expect(context).toHaveTextContent("can overlap and span seasons");
    expect(context).toHaveTextContent("earlier matches in that season");
    expect(context).toHaveTextContent("when the rates were calculated");
    expect(context).toHaveTextContent("Match dates are unavailable");
  });

  it("renders Como's stored soccer ranks with the published pack caveat and receipt", () => {
    render(<EntityPage params={{ pack: "soccer", slug: "como" }} />);

    expect(screen.getByRole("heading", { name: "Como" })).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Percentile rank 92 among 187 measured profiles" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("img", { name: "Percentile rank 100 among 187 measured profiles" }).length).toBeGreaterThan(0);
    const note = rankNote();
    expect(note).toHaveTextContent("published soccer pack");
    expect(note).toHaveTextContent("half the percentage tied");
    expect(note).toHaveTextContent("rounded to a whole number");
    expect(note).toHaveTextContent("six divisions without team league or match dates");
    expect(note).toHaveTextContent("like-for-like comparisons are unverified");
    expect(note).not.toHaveTextContent("compatible published cohort");
    expect(within(note).getByRole("button", { name: /receipt: percentile ranks/ })).toHaveTextContent("Snapshot generated 2026-07-24");
    fireEvent.click(within(note).getByRole("button"));
    expect(within(note).getByRole("link", { name: "webapp/public/data/showcase/entity_percentiles.json" }))
      .toHaveAttribute("href", "/data/showcase/entity_percentiles.json");
  });

  it("counts all three tied zero-ball states among the twelve count profiles", () => {
    render(<EntityPage params={{ pack: "mlb_pitch", slug: "0_0" }} />);
    const balls = screen.getByText("Balls in count").closest("div")!;
    const caption = "Percentile rank 25 among 12 measured profiles";
    expect(within(balls).getByRole("img", { name: caption })).toHaveTextContent(caption);
    expect(balls).not.toHaveTextContent("pct 25 of 12");
    expect(rankNote()).toHaveTextContent("including all ties");
  });

  it("describes MLB pitch ranks as calculated within the card-type cohort", () => {
    render(<EntityPage params={{ pack: "mlb_pitch", slug: "ch" }} />);

    expect(screen.getAllByRole("img", { name: /Percentile rank .* among 19 measured profiles/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("img", { name: /Percentile rank .* among 61 measured profiles/ })).not.toBeInTheDocument();
    const note = rankNote();
    expect(note).toHaveTextContent("within the MLB pitch types group using each field's measured values");
    expect(note).toHaveTextContent("percentage at or below");
    expect(note).not.toHaveTextContent("half the percentage tied");
    expect(note).not.toHaveTextContent("published pack");
    fireEvent.click(within(note).getByRole("button"));
    expect(within(note).getByRole("link", { name: "webapp/public/data/showcase/atlas_mlb_pitch_manifest.json" }))
      .toHaveAttribute("href", "/data/showcase/atlas_mlb_pitch_manifest.json");
  });

  it("labels Gobert's source zero and avoids inferring attempts or shot location", () => {
    render(<EntityPage params={{ pack: "nba_players", slug: "rudy_gobert" }} />);
    const cell = screen.getByText("Three-point percentage, corpus seasons").closest("div")!;
    expect(cell).toHaveTextContent("0.0%");
    expect(cell).toHaveTextContent("no attempts");
    expect(within(cell).queryByRole("img")).toBeNull();
    expect(screen.getByText("Counts behind the percentile ranks").closest("details")).not.toHaveTextContent("Three-point percentage");
    expect(document.body).toHaveTextContent("shot locations");
    expect(document.body).not.toHaveTextContent(/every attempt is close range|no meaningful three-point|nothing outside the paint/);
    expect(screen.getAllByRole("img", { name: /Percentile rank/ })).toHaveLength(8);
  });

  it("explains the published three-point ranking population for NBA players", () => {
    render(<EntityPage params={{ pack: "nba_players", slug: "nolan_traore" }} />);

    const note = rankNote();
    expect(note).toHaveTextContent("unknown attempts");
    expect(note).toHaveTextContent("half the percentage tied");
    expect(screen.getByRole("img", { name: /among 482 published profiles/ })).toBeInTheDocument();
    expect(note).not.toHaveTextContent("compatible published cohort");
    expect(note).not.toHaveTextContent("six divisions");
  });

  it("omits rank context when a calibration card has no published percentiles", () => {
    render(<EntityPage params={{ pack: "calibration", slug: "mlb_inning_1" }} />);

    expect(screen.getByRole("heading", { name: /mlb inning 1/i })).toBeInTheDocument();
    expect(screen.queryByText(/Stored percentiles rank|Percentiles are calculated/)).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Percentile rank/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /entity_percentiles\.json/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Counts behind the percentile ranks")).toBeNull();
  });

  it.each([
    ["mlb_pitch", "ch", "5 individual values and 3 distributions are available. Sample notes appear below."],
    ["mlb_pitch", "ath", "4 individual values, 1 distribution, and 1 table are available. Sample notes appear below."],
    ["calibration", "mlb_band_0_2", "4 individual values and 1 table are available. Sample notes appear below."],
  ])("summarizes all published measurement sections for %s/%s", (pack, slug, expected) => {
    render(<EntityPage params={{ pack, slug }} />);
    expect(screen.getByRole("complementary", { name: "Available measurements" })).toHaveTextContent(expected);
  });

  it("retains an authored Scout summary when one is published", () => {
    render(<EntityPage params={{ pack: "calibration", slug: "mlb_inning_5" }} />);
    const scout = screen.getByRole("complementary", { name: "Scout note" });
    expect(scout).toHaveTextContent("The published MLB inning-5 checkpoint records model ECE 0.0891 and market ECE 0.0355 across 3,139 rows.");
    expect(scout).not.toHaveTextContent(/individual values.*available/);
  });
});
