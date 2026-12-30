import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CompareExperience } from "./CompareExperience";

const manifest = { entries: [
  { entity: "Alpha", card_path: "atlas/alpha.png", floors: "alpha published floor", status: "complete", key_numbers: { career_pts_per36: 10 } },
  { entity: "Beta", card_path: "atlas/beta.png", floors: "beta published floor", key_numbers: { career_pts_per36: 14 } },
] };
const percentiles = { packs: { nba_players: { n_in_pack: 2, fields: { career_pts_per36: { n_ranked: 2 } }, entities: { alpha: { career_pts_per36: 25 }, beta: { career_pts_per36: 75 } } } } };
const comparables = { packs: { nba_players: { entities: { alpha: { similar: [{ slug: "beta", name: "Beta", score: 0.75 }] } } } } };
const invalidRankManifest = { entries: [
  { entity: "Alpha", card_path: "atlas/alpha.png", key_numbers: { null_raw: null, zero_raw: 0, nan_raw: NaN, infinite_raw: Infinity, out_of_range: 8 } },
  { entity: "Beta", card_path: "atlas/beta.png", key_numbers: { null_raw: 4, zero_raw: 2, nan_raw: 4, infinite_raw: 4, out_of_range: 4 } },
] };
const invalidRankPercentiles = { packs: { nba_players: { n_in_pack: 2, fields: {
  null_raw: { n_ranked: 2 }, zero_raw: { n_ranked: 2 }, nan_raw: { n_ranked: 2 }, infinite_raw: { n_ranked: 2 }, out_of_range: { n_ranked: 2 },
}, entities: { alpha: { null_raw: 50, zero_raw: 0, nan_raw: 50, infinite_raw: 50, out_of_range: 101 }, beta: { null_raw: 50, zero_raw: 50, nan_raw: NaN, infinite_raw: Infinity, out_of_range: -1 } } } } };
const tennisManifest = { entries: [
  { entity: "Alpha (ATP)", card_path: "atlas/alpha.png", as_of: "2026-07-19", floors: "hard_n>=30", key_numbers: { hard_wr_career: .69, clay_wr_career: .74 } },
  { entity: "Beta (ATP)", card_path: "atlas/beta.png", as_of: "2026-07-19", floors: "hard_n>=30", key_numbers: { hard_wr_career: .5 } },
] };
const tennisPercentiles = { packs: { tennis: { n_in_pack: 2, fields: { hard_wr_career: { n_ranked: 2 }, clay_wr_career: { n_ranked: 1 } }, entities: { alpha: { hard_wr_career: 75, clay_wr_career: 80 }, beta: { hard_wr_career: 25 } } } } };
const destinationManifest = { entries: [
  { entity: "Gamma", card_path: "atlas/gamma.png", key_numbers: { career_pts_per36: 15 } },
  { entity: "Delta", card_path: "atlas/delta.png", key_numbers: { career_pts_per36: 11 } },
] };
const destinationPercentiles = { packs: { nba_players: { n_in_pack: 2, fields: { career_pts_per36: { n_ranked: 2 } }, entities: { gamma: { career_pts_per36: 80 }, delta: { career_pts_per36: 20 } } } } };
const datalistValues = (id: string) => Array.from(document.querySelectorAll(`#${id} option`)).map((option) => option.getAttribute("value"));

describe("CompareExperience controls", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/analytics/compare");
    vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve({
      ok: true,
      json: async () => url.includes("atlas_tennis_manifest") ? tennisManifest : url.includes("atlas_nba_manifest") ? manifest : url.includes("percentiles") ? percentiles : comparables,
    })));
  });

  it("loads a same-pack pair, exposes its rank, swaps it, and writes shareable state", async () => {
    render(<CompareExperience />);
    const a = await screen.findByLabelText("Profile A");
    const b = screen.getByLabelText("Profile B");
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    expect(b).toHaveValue("Beta");
    expect(datalistValues("compare-entities-a")).toContain("Beta");
    expect(screen.getByText("25th percentile")).toBeInTheDocument();
    expect(screen.getAllByText("Ranked among 2 profiles").length).toBeGreaterThan(0);
    expect(screen.getByRole("table")).toHaveAccessibleName("Published values and within-pack percentile ranks");
    expect(screen.getAllByRole("img", { name: "25th percentile visual bar" })[0]).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Largest measured differences" })).toBeInTheDocument();
    expect(screen.getAllByText("Closest comparables")).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Beta" }).some((link) => link.getAttribute("href") === "/analytics/players/nba_players/beta")).toBe(true);
    expect(screen.getByText("0.750")).toBeInTheDocument();
    expect(screen.getByText("No published comparable profiles for this profile.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Percentile ladder" })).toBeInTheDocument();
    expect(screen.getByText("1 measurement with published ranks for both profiles")).toBeInTheDocument();
    expect(screen.getByText(/Higher means a higher raw measured value, never better/)).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toContain("pack=nba_players"));
    expect(window.location.search).toContain("a=alpha");
    expect(window.location.search).toContain("b=beta");

    fireEvent.change(a, { target: { value: "Beta" } });
    await waitFor(() => expect(a).toHaveValue("Beta"));
    expect(b).toHaveValue("Alpha");
    expect(window.location.search).toContain("a=beta");
    expect(window.location.search).toContain("b=alpha");

    fireEvent.change(a, { target: { value: "alpha" } });
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    expect(b).toHaveValue("Beta");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    await waitFor(() => expect(a).toHaveValue("Beta"));
    expect(b).toHaveValue("Alpha");
    expect(window.location.search).toContain("a=beta");
    expect(window.location.search).toContain("b=alpha");
  });

  it.each(["change", "Enter"])("recovers a partial B query and swaps duplicate selections on %s", async (event) => {
    const view = render(<CompareExperience />);
    const a = screen.getByLabelText("Profile A");
    const b = screen.getByLabelText("Profile B");
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    fireEvent.change(b, { target: { value: " aL " } });
    expect(screen.getByRole("status")).toHaveTextContent("Matching profile is selected in the other slot. Enter its full name to swap, or choose a different profile.");
    fireEvent.change(b, { target: { value: " bE " } });
    expect(screen.getByRole("status")).toHaveTextContent("Select a matching profile from the list.");
    fireEvent.change(b, { target: { value: "Unknown" } });
    expect(screen.getByRole("status")).toHaveTextContent("No published profile named Unknown in this pack.");
    expect(screen.queryByRole("heading", { name: "Largest measured differences" })).not.toBeInTheDocument();
    expect(window.location.search).toBe("?pack=nba_players&a=alpha&b=beta");
    if (event === "change") fireEvent.change(b, { target: { value: " alpha " } });
    else fireEvent.keyDown(b, { key: "Enter", target: { value: " alpha " } });
    await waitFor(() => expect(a).toHaveValue("Beta"));
    expect(b).toHaveValue("Alpha");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Largest measured differences" })).toBeInTheDocument();
    expect(window.location.search).toBe("?pack=nba_players&a=beta&b=alpha");
    fireEvent.keyDown(b, { key: "Enter" });
    expect(a).toHaveValue("Beta");
    expect(b).toHaveValue("Alpha");
    view.unmount();
    render(<CompareExperience />);
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Beta"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("Alpha");
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    expect(screen.getByLabelText("Profile A")).toHaveValue("Alpha");
    expect(screen.getByLabelText("Profile B")).toHaveValue("Beta");
    expect(window.location.search).toBe("?pack=nba_players&a=alpha&b=beta");
  });

  it("offers sport-first entry tabs and switches the active sport", async () => {
    render(<CompareExperience />);
    await screen.findByLabelText("Profile A");
    const soccer = screen.getByRole("button", { name: "Soccer" });
    expect(screen.getByRole("button", { name: "Basketball" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(soccer);
    expect(soccer).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(window.location.search).toContain("pack=soccer"));
  });

  it("keeps the final rapid sport choice in the chip, pack control, and URL", async () => {
    render(<CompareExperience />);
    await screen.findByLabelText("Profile A");
    fireEvent.click(screen.getByRole("button", { name: "Soccer" }));
    fireEvent.click(screen.getByRole("button", { name: "Tennis" }));
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    fireEvent.click(screen.getByRole("button", { name: "Baseball" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Baseball" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("combobox", { name: "Pack" })).toHaveValue("mlb_batters");
    expect(window.location.search).toBe("?pack=mlb_batters");
  });

  it("selects the current name on click, so the first letter typed replaces it", async () => {
    render(<CompareExperience />);
    for (const [label, name] of [["Profile A", "Alpha"], ["Profile B", "Beta"]]) {
      const box = await screen.findByLabelText<HTMLInputElement>(label);
      await waitFor(() => expect(box).toHaveValue(name));
      box.setSelectionRange(0, 0);
      fireEvent.click(box);
      expect([box.selectionStart, box.selectionEnd]).toEqual([0, name.length]);
    }
  });

  it("commits a datalist keyboard selection on Enter", async () => {
    render(<CompareExperience />);
    const a = await screen.findByLabelText("Profile A");
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("Beta");
    expect(datalistValues("compare-entities-a")).toContain("Beta");
    fireEvent.keyDown(a, { key: "ArrowDown", target: { value: "Beta" } });
    fireEvent.keyDown(a, { key: "Enter", target: { value: "Beta" } });
    await waitFor(() => expect(a).toHaveValue("Beta"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("Alpha");
    expect(window.location.search).toContain("a=beta");
  });

  it("keeps a quick sport selection URL when the previous pack settles and the new load fails", async () => {
    let resolveNba: (response: Response) => void = () => undefined;
    let rejectSoccer: (error: Error) => void = () => undefined;
    const pendingNba = new Promise<Response>((resolve) => { resolveNba = resolve; });
    const pendingSoccer = new Promise<Response>((_, reject) => { rejectSoccer = reject; });
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.includes("atlas_nba_manifest")) return pendingNba;
      if (url.includes("atlas_soccer_manifest")) return pendingSoccer;
      return Promise.resolve({ ok: true, json: async () => url.includes("percentiles") ? percentiles : comparables } as Response);
    });
    render(<CompareExperience />);
    await waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalledWith(expect.stringContaining("atlas_nba_manifest"), expect.any(Object)));
    fireEvent.click(screen.getByRole("button", { name: "Soccer" }));
    expect(window.location.search).toBe("?pack=soccer");
    resolveNba({ ok: true, json: async () => manifest } as Response);
    await waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalledWith(expect.stringContaining("atlas_soccer_manifest"), expect.any(Object)));
    expect(window.location.search).toBe("?pack=soccer");
    rejectSoccer(new Error("offline"));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(window.location.search).toBe("?pack=soccer");
    expect(screen.getByRole("button", { name: "Soccer" })).toHaveAttribute("aria-pressed", "true");
  });

  it("supports retry after a failed load and rejects an unmatched typed profile", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    render(<CompareExperience />);
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.getByText("Comparison data unavailable.")).toHaveAttribute("aria-live", "polite");
    expect(screen.queryByText("Loading published pack data...")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    const a = await screen.findByLabelText("Profile A");
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    expect(screen.getByText("2 profiles in NBA players.")).toBeInTheDocument();
    expect(screen.queryByText("Comparison data unavailable.")).not.toBeInTheDocument();
    fireEvent.change(a, { target: { value: "No Such Profile" } });
    expect(screen.getByRole("status")).toHaveTextContent("No published profile named No Such Profile in this pack.");
    expect(screen.queryByText("25th percentile")).not.toBeInTheDocument();
  });

  it("renders ranks only for finite raw values and published 0-100 percentiles", async () => {
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_nba_manifest") ? invalidRankManifest : url.includes("percentiles") ? invalidRankPercentiles : comparables } as Response); });
    render(<CompareExperience />);
    expect(await screen.findByText("0th percentile")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "0th percentile visual bar" })[0]).toBeInTheDocument();
    expect(screen.getAllByText("Ranked among 2 profiles")).toHaveLength(3);
    expect(screen.getAllByText("Not ranked").length).toBeGreaterThanOrEqual(7);
    expect(screen.queryByText("101st percentile")).not.toBeInTheDocument();
    expect(screen.queryByText("-1st percentile")).not.toBeInTheDocument();
  });

  it("keeps the loaded pair and share URL when the active sport is selected again", async () => {
    render(<CompareExperience />);
    const a = await screen.findByLabelText("Profile A");
    await waitFor(() => expect(a).toHaveValue("Alpha"));
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    expect(screen.getByLabelText("Profile A")).toHaveValue("Alpha");
    expect(screen.getByLabelText("Profile B")).toHaveValue("Beta");
    expect(screen.getByRole("heading", { name: "Largest measured differences" })).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toBe("?pack=nba_players&a=alpha&b=beta"));
    const settledQuery = window.location.search;
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    expect(window.location.search).toBe(settledQuery);
    expect(screen.getByLabelText("Profile A")).toHaveValue("Alpha");
    expect(screen.getByLabelText("Profile B")).toHaveValue("Beta");
    const evidence = screen.getAllByText("Published evidence");
    fireEvent.click(evidence[0]);
    fireEvent.click(evidence[1]);
    expect(screen.getByText(/alpha published floor/)).toBeInTheDocument();
    expect(screen.getByText(/beta published floor/)).toBeInTheDocument();
    expect(screen.getByText("Status:")).toBeInTheDocument();
    expect(screen.getByText("complete")).toBeInTheDocument();
  });

  it("keeps an NBA team pair when the active Basketball tab is selected", async () => {
    const teams = { entries: [
      { entity: "BOS", card_path: "atlas/bos.png", key_numbers: { team_full_name: "Boston Celtics", ppg_latest_season: 116 } },
      { entity: "DEN", card_path: "atlas/den.png", key_numbers: { team_full_name: "Denver Nuggets", ppg_latest_season: 118 } },
    ] };
    const teamPercentiles = { packs: { nba_teams: { n_in_pack: 2, fields: { ppg_latest_season: { n_ranked: 2 } }, entities: { bos: { ppg_latest_season: 25 }, den: { ppg_latest_season: 75 } } } } };
    window.history.replaceState(null, "", "/analytics/compare?pack=nba_teams&a=bos&b=den");
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_nba_teams_manifest") ? teams : url.includes("percentiles") ? teamPercentiles : comparables } as Response); });
    render(<CompareExperience />);
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Boston Celtics"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("Denver Nuggets");
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    expect(window.location.search).toBe("?pack=nba_teams&a=bos&b=den");
    expect(screen.getByLabelText("Profile A")).toHaveValue("Boston Celtics");
  });

  it("restores a tennis surface deep link without serializing the default pack, updates it, and removes it outside tennis", async () => {
    window.history.replaceState({ next: true }, "", "/analytics/compare?pack=tennis&a=alpha&b=beta&surface=clay");
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_tennis_manifest") ? tennisManifest : url.includes("percentiles") ? tennisPercentiles : comparables } as Response); });
    render(<CompareExperience />);
    expect(await screen.findByRole("heading", { name: "Recorded surface history" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clay" })).toHaveAttribute("aria-pressed", "true");
    expect(window.location.search).toContain("pack=tennis");
    expect(window.location.search).toContain("surface=clay");
    fireEvent.click(screen.getByRole("button", { name: "Grass" }));
    await waitFor(() => expect(window.location.search).toContain("surface=grass"));
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Beta (ATP)"));
    window.history.pushState({ next: true }, "", "/analytics/compare?pack=tennis&a=alpha&b=beta&surface=clay");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Clay" })).toHaveAttribute("aria-pressed", "true"));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Alpha (ATP)"));
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    await waitFor(() => expect(window.location.search).not.toContain("surface="));
    expect(window.history.state).toEqual({ next: true });
  });

  it("keeps a cross-pack popstate pair in the URL while its destination pack is pending or rejected, then restores it on retry", async () => {
    let rejectDestination: (error: Error) => void = () => undefined;
    let destinationAttempt = 0;
    const pendingDestination = new Promise<Response>((_, reject) => { rejectDestination = reject; });
    window.history.replaceState(null, "", "/analytics/compare?pack=tennis&a=alpha&b=beta&surface=hard");
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.includes("atlas_tennis_manifest")) return Promise.resolve({ ok: true, json: async () => tennisManifest } as Response);
      if (url.includes("atlas_nba_manifest")) {
        destinationAttempt += 1;
        return destinationAttempt === 1 ? pendingDestination : Promise.resolve({ ok: true, json: async () => destinationManifest } as Response);
      }
      if (url.includes("percentiles")) return Promise.resolve({ ok: true, json: async () => destinationAttempt ? destinationPercentiles : tennisPercentiles } as Response);
      return Promise.resolve({ ok: true, json: async () => comparables } as Response);
    });
    render(<CompareExperience />);
    expect(await screen.findByRole("heading", { name: "Recorded surface history" })).toBeInTheDocument();
    window.history.pushState(null, "", "/analytics/compare?pack=nba_players&a=gamma&b=delta");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(window.location.search).toBe("?pack=nba_players&a=gamma&b=delta"));
    expect(screen.queryByRole("heading", { name: "Recorded surface history" })).not.toBeInTheDocument();
    rejectDestination(new Error("offline"));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(window.location.search).toBe("?pack=nba_players&a=gamma&b=delta");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Gamma"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("Delta");
  });

});
