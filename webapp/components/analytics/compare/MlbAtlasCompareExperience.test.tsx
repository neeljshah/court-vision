import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CompareExperience } from "./CompareExperience";
import { ComparisonResults } from "./ComparisonResults";
import { normalizeComparisonPack } from "@/lib/analytics/comparisonData";
import atlasPitchManifest from "../../../public/data/showcase/atlas_mlb_pitch_manifest.json";

const comparables = { packs: {} };
const pitchManifest = { entries: [
  { entity: "pitch_type:FF", card_path: "atlas/ff.png", as_of: "2025-09-28", key_numbers: { n_pitches: 100, count_leverage_pct: { pitcher_ahead: 30, even: 40, pitcher_behind: 30 } } },
  { entity: "pitch_type:SC", card_path: "atlas/sc.png", as_of: "2025-09-28", key_numbers: { n_pitches: 7, count_leverage_pct: { pitcher_ahead: 0, even: 42.9, pitcher_behind: 57.1 } } },
] };
const pitchPercentiles = { packs: { mlb_pitch: { n_in_pack: 2, fields: { n_pitches: { n_ranked: 2 } }, entities: { ff: { n_pitches: 90 }, sc: { n_pitches: 10 } } } } };
const mixedPitchManifest = { entries: [
  { entity: "pitch_type:FF", card_path: "atlas/ff.png", key_numbers: { n_pitches: 100, count_leverage_pct: { pitcher_ahead: 30, even: 40, pitcher_behind: 30 } } },
  { entity: "team:NYY", card_path: "atlas/nyy.png", key_numbers: { n_pitches: 200 } },
] };
const familyPitchManifest = { entries: [
  ...pitchManifest.entries,
  { entity: "team:NYY", card_path: "atlas/nyy.png", key_numbers: { n_pitches: 200 } },
  { entity: "team:BOS", card_path: "atlas/bos.png", key_numbers: { n_pitches: 180 } },
  { entity: "count:0-0", card_path: "atlas/count00.png", key_numbers: { n_pitches: 90 } },
  { entity: "count:1-2", card_path: "atlas/count12.png", key_numbers: { n_pitches: 80 } },
] };
const familyPitchPercentiles = { packs: { mlb_pitch: { n_in_pack: 6, fields: { n_pitches: { n_ranked: 6 } }, entities: { ff: { n_pitches: 90 }, sc: { n_pitches: 10 }, nyy: { n_pitches: 80 }, bos: { n_pitches: 60 }, count00: { n_pitches: 50 }, count12: { n_pitches: 40 } } } } };
const datalistValues = (id: string) => Array.from(document.querySelectorAll(`#${id} option`)).map((option) => option.getAttribute("value"));
const mockFamilyFetch = () => vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_mlb_pitch_manifest") ? familyPitchManifest : url.includes("percentiles") ? familyPitchPercentiles : comparables } as Response); });
const ffSlManifest = { entries: atlasPitchManifest.entries.filter((entry) => entry.entity === "pitch_type:FF" || entry.entity === "pitch_type:SL") };
const mockPitchFetch = (manifest: unknown, percentiles: unknown = pitchPercentiles) => vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_mlb_pitch_manifest") ? manifest : url.includes("percentiles") ? percentiles : comparables } as Response); });

describe("MLB atlas comparison controls", () => {
  beforeEach(() => { window.history.replaceState(null, "", "/analytics/compare"); vi.stubGlobal("fetch", vi.fn()); });

  it("shows count context for same-family pitch types without percentile claims", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=ff&b=sc");
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL, _init?: RequestInit) => { const url = String(input); return Promise.resolve({ ok: true, json: async () => url.includes("atlas_mlb_pitch_manifest") ? pitchManifest : url.includes("percentiles") ? pitchPercentiles : comparables } as Response); });
    render(<CompareExperience />);
    expect(await screen.findByRole("heading", { name: "Recorded count context" })).toBeInTheDocument();
    expect(screen.getByText("0.0%")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Published raw values" })).toBeInTheDocument();
    expect(screen.queryByText("90th percentile")).not.toBeInTheDocument();
    expect(screen.getByText(/Source percentiles mix pitch types, teams, and count states/)).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "MLB pitch atlas" })).toBeInTheDocument();
    expect(window.location.search).not.toContain("family=");
  });

  it("shows published FF and SL release-speed quantiles as unranked mph values", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=ff&b=sl");
    mockPitchFetch(ffSlManifest, { packs: { mlb_pitch: { fields: { n_pitches: { n_ranked: 2 }, velo_p50: { n_ranked: 2 } } } } });
    render(<CompareExperience />);
    const table = await screen.findByRole("table", { name: "Published raw values" });
    for (const [label, ff, sl] of [
      ["Release speed P10", "91.3", "82.7"],
      ["Release speed median (P50)", "94.5", "86.4"],
      ["Release speed P90", "97.7", "89.7"],
    ]) {
      const row = within(table).getByRole("row", { name: new RegExp(label.replace(/[()]/g, "\\$&")) });
      expect(row).toHaveTextContent("mph");
      expect(within(row).getByText(ff)).toBeInTheDocument();
      expect(within(row).getByText(sl)).toBeInTheDocument();
      expect(row).not.toHaveTextContent(/ranked|percentile gap/i);
    }
    expect(within(table).getAllByRole("rowheader", { name: /Release speed median \(P50\)/ })).toHaveLength(1);
    expect(screen.getByText(/recorded release speeds, excluding missing values/)).toBeInTheDocument();
    expect(screen.getByText(/number of recorded speeds is not published separately/)).toBeInTheDocument();
    expect(screen.getByText(/latest game date in the pull/)).toBeInTheDocument();
    expect(screen.getAllByText("As of 2025-09-28")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    const swapped = within(screen.getByRole("table", { name: "Published raw values" })).getByRole("row", { name: /Release speed P10/ });
    expect(within(swapped).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["82.7", "91.3"]);
  });

  it("shows missing and nonfinite release-speed values without inventing ranks or a velocity count", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=ff&b=sc");
    mockPitchFetch({ entries: [
      { entity: "pitch_type:FF", card_path: "atlas/ff.png", key_numbers: { n_pitches: 100, velo_p10: 0, velo_p50: 94.5, velo_p90: Infinity } },
      { entity: "pitch_type:SC", card_path: "atlas/sc.png", key_numbers: { n_pitches: 7, velo_p10: null, velo_p90: 86.5 } },
    ] }, { packs: {} });
    render(<CompareExperience />);
    const table = await screen.findByRole("table", { name: "Published raw values" });
    expect(within(table).getByRole("row", { name: /Release speed P10 mph 0 Not reported/ })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /Release speed median \(P50\) mph 94\.5 Not reported/ })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /Release speed P90 mph Not reported 86\.5/ })).toBeInTheDocument();
    expect(within(table).queryByText(/Ranked among/)).not.toBeInTheDocument();
    expect(screen.queryByText(/velocity observations|speed observations/i)).not.toBeInTheDocument();
  });

  it.each([
    ["team:NYY", "team:BOS", "nyy", "bos", "28.4", "28.7"],
    ["count:0-0", "count:0-1", "0_0", "0_1", "32.6", "28.2"],
  ])("shows published pitch codes beside their shares for %s and %s", async (sourceA, sourceB, a, b, shareA, shareB) => {
    const entries = [sourceA, sourceB].map((entity) => atlasPitchManifest.entries.find((entry) => entry.entity === entity)!);
    expect(entries.map((entry) => entry.key_numbers.top_pitch_type)).toEqual(["FF", "FF"]);
    expect(entries.map((entry) => String(entry.key_numbers.top_pitch_type_pct))).toEqual([shareA, shareB]);
    window.history.replaceState(null, "", `/analytics/compare?pack=mlb_pitch&a=${a}&b=${b}`);
    mockPitchFetch({ entries }, sourceA.startsWith("count:") ? { packs: {} } : { packs: { mlb_pitch: { fields: { top_pitch_type_pct: { n_ranked: 42 } } } } });
    render(<CompareExperience />);
    const table = await screen.findByRole("table", { name: "Published raw values" });
    const code = within(table).getByRole("row", { name: "Most common pitch type FF FF" });
    const share = code.nextElementSibling!;
    expect(within(share as HTMLElement).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([`${shareA}%`, `${shareB}%`]);
    expect(within(table).getAllByRole("rowheader", { name: /top pitch type/ })).toHaveLength(1);
    expect(table).not.toHaveTextContent(/ranked|percentile gap/i);
    expect(screen.getByText(sourceA.startsWith("team:") ? /within each pitching team/
      : /all pitches within each count subset, including those without a recorded type/)).toBeInTheDocument();
    expect(screen.getAllByText("As of 2025-09-28")).toHaveLength(2);
    for (const entry of entries) expect(screen.getAllByText(entry.floors).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "raw manifest" })).toHaveAttribute("href", "/data/showcase/atlas_mlb_pitch_manifest.json");
    expect(screen.getByRole("link", { name: "raw percentiles" })).toHaveAttribute("href", "/data/showcase/entity_percentiles.json");
    expect(screen.getByRole("link", { name: "raw comparables" })).toHaveAttribute("href", "/data/showcase/entity_comparables.json");
  });

  it("keeps different codes and zero shares paired on swap without percentile metadata", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=nyy&b=bos");
    mockPitchFetch({ entries: familyPitchManifest.entries.slice(2, 4).map((entry, index) => ({ ...entry, key_numbers: { top_pitch_type: index ? "FF" : " SL ", top_pitch_type_pct: index ? 100 : 0 } })) }, { packs: {} });
    render(<CompareExperience />);
    const table = await screen.findByRole("table", { name: "Published raw values" });
    expect(within(table).getByRole("row", { name: "Most common pitch type SL FF" })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /top pitch type % % 0\.0% 100\.0%/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    expect(within(table).getByRole("row", { name: "Most common pitch type FF SL" })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /top pitch type % % 100\.0% 0\.0%/ })).toBeInTheDocument();
    expect(table).not.toHaveTextContent(/ranked|percentile gap/i);
    expect(screen.getByText(/within each pitching team/)).toBeInTheDocument();
  });

  it.each([undefined, null, 42, {}, [], true, "", "   ", " UNK "])("reports missing or malformed codes honestly and retains UNK (%j)", async (value) => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=nyy&b=bos");
    mockPitchFetch({ entries: familyPitchManifest.entries.slice(2, 4).map((entry) => ({ ...entry, key_numbers: { top_pitch_type: value } })) }, { packs: { mlb_pitch: { fields: { top_pitch_type: {}, top_pitch_type_pct: {} } } } });
    render(<CompareExperience />);
    const table = await screen.findByRole("table", { name: "Published raw values" });
    const code = within(table).getByRole("row", { name: /Most common pitch type/ });
    expect(within(code).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(Array(2).fill(value === " UNK " ? "UNK" : "Not reported"));
    expect(within(table).getAllByRole("rowheader", { name: "Most common pitch type" })).toHaveLength(1);
    expect(within(table).getByRole("row", { name: /top pitch type % % Not reported Not reported/ })).toBeInTheDocument();
  });

  it.each([["ff", "sc"], ["ff", "nyy"]])("withholds pitch-code context for %s and %s", async (a, b) => {
    window.history.replaceState(null, "", `/analytics/compare?pack=mlb_pitch&a=${a}&b=${b}`);
    mockPitchFetch({ entries: familyPitchManifest.entries.map((entry) => ({ ...entry, key_numbers: { ...entry.key_numbers, top_pitch_type: "FF", top_pitch_type_pct: 50 } })) }, familyPitchPercentiles);
    render(<CompareExperience />);
    await screen.findByRole("heading", { name: "pitch type FF" });
    expect(screen.queryByRole("rowheader", { name: "Most common pitch type" })).not.toBeInTheDocument();
    expect(screen.queryByText(/within each pitching team|within each count subset/)).not.toBeInTheDocument();
  });

  it("withholds MLB pitch-code context in other packs", () => {
    const manifest = { entries: familyPitchManifest.entries.map((entry) => ({ ...entry, key_numbers: { ...entry.key_numbers, top_pitch_type: "FF", top_pitch_type_pct: 50 } })) };
    const pack = normalizeComparisonPack("nba_players", manifest, { packs: { nba_players: { fields: { n_pitches: {} } } } }, comparables);
    render(<ComparisonResults pack={pack} a={pack.entities[2]} b={pack.entities[3]} manifest="nba.json" surface="hard" onSurfaceChange={() => {}} />);
    expect(screen.queryByRole("rowheader", { name: "Most common pitch type" })).not.toBeInTheDocument();
  });

  it.each([
    ["team", "nyy", "bos"],
    ["count", "count00", "count12"],
    ["mixed", "ff", "nyy"],
  ])("withholds release-speed rows for %s MLB atlas pairs", async (_family, a, b) => {
    window.history.replaceState(null, "", `/analytics/compare?pack=mlb_pitch&a=${a}&b=${b}`);
    mockPitchFetch({ entries: familyPitchManifest.entries.map((entry) => ({ ...entry, key_numbers: { ...entry.key_numbers, velo_p10: 60, velo_p50: 80, velo_p90: 100 } })) }, familyPitchPercentiles);
    render(<CompareExperience />);
    if (_family === "mixed") await screen.findByText(/Choose two pitch types, two teams, or two count states/);
    else await screen.findByRole("table", { name: "Published raw values" });
    expect(screen.queryByRole("rowheader", { name: /Release speed/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/recorded release speeds, excluding missing values/)).not.toBeInTheDocument();
  });

  it("restores incomplete family links and filters sharable record selections", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&family=team");
    mockFamilyFetch(); render(<CompareExperience />);
    const family = await screen.findByLabelText("MLB atlas record type");
    await waitFor(() => expect(screen.getByRole("option", { name: "Pitch types (2)" })).toBeInTheDocument());
    expect(family).toHaveValue("team");
    expect(screen.getByRole("option", { name: "Teams (2)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Count states (2)" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Profile A"), { target: { value: "team NYY" } });
    await waitFor(() => expect(window.location.search).toBe("?pack=mlb_pitch&family=team&a=nyy"));
    expect(datalistValues("compare-entities-a")).toEqual(["team NYY", "team BOS"]);
    expect(datalistValues("compare-entities-b")).toEqual(["team BOS"]);
    fireEvent.change(family, { target: { value: "team" } });
    expect(screen.getByLabelText("Profile A")).toHaveValue("team NYY");
    fireEvent.change(screen.getByLabelText("Profile B"), { target: { value: "team BOS" } });
    await waitFor(() => expect(window.location.search).toBe("?pack=mlb_pitch&family=team&a=nyy&b=bos"));
  });

  it("keeps the active family and clears only after a new family choice", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=ff&b=sc");
    mockFamilyFetch(); render(<CompareExperience />);
    expect(await screen.findByRole("heading", { name: "pitch type FF" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("MLB atlas record type"), { target: { value: "pitch_type" } });
    expect(window.location.search).toBe("?pack=mlb_pitch&a=ff&b=sc");
    fireEvent.change(screen.getByLabelText("MLB atlas record type"), { target: { value: "count" } });
    await waitFor(() => expect(window.location.search).toBe("?pack=mlb_pitch&family=count"));
  });

  it("restores partial and contradictory MLB links honestly", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&family=count");
    mockFamilyFetch(); render(<CompareExperience />);
    await screen.findByRole("option", { name: "Pitch types (2)" });
    window.history.pushState(null, "", "/analytics/compare?pack=mlb_pitch&a=nyy");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("team NYY"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("");
    window.history.pushState(null, "", "/analytics/compare?pack=mlb_pitch&b=bos");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue(""));
    expect(screen.getByLabelText("Profile B")).toHaveValue("team BOS");
    window.history.pushState(null, "", "/analytics/compare?pack=mlb_pitch&family=pitch_type&a=nyy&b=bos");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(screen.getByLabelText("MLB atlas record type")).toHaveValue("team"));
    await waitFor(() => expect(window.location.search).toBe("?pack=mlb_pitch&a=nyy&b=bos"));
  });

  it("serializes a cleared MLB input without restoring its old profile", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&family=team&a=nyy&b=bos");
    mockFamilyFetch(); render(<CompareExperience />);
    const aInput = await screen.findByLabelText("Profile A");
    await waitFor(() => expect(aInput).toHaveValue("team NYY"));
    fireEvent.change(aInput, { target: { value: "" } });
    await waitFor(() => expect(window.location.search).toBe("?pack=mlb_pitch&family=team&b=bos"));
  });

  it.each(["A", "B"])("explains a duplicate MLB profile in slot %s and recovers without replacing the other selection", async (slot) => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&family=team&a=nyy&b=bos");
    mockFamilyFetch(); render(<CompareExperience />);
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("team NYY"));
    const input = screen.getByLabelText(`Profile ${slot}`);
    const other = slot === "A" ? "team bos" : "team nyy";
    const original = slot === "A" ? "team NYY" : "team BOS";
    fireEvent.change(input, { target: { value: ` ${other} ` } });
    expect(screen.getByRole("status")).toHaveTextContent(`${other} is already selected. Choose a different profile for A or B.`);
    expect(screen.queryByRole("table", { name: "Published raw values" })).not.toBeInTheDocument();
    expect(window.location.search).toBe("?pack=mlb_pitch&family=team&a=nyy&b=bos");
    fireEvent.change(input, { target: { value: "Missing" } });
    expect(screen.getByRole("status")).toHaveTextContent("No published profile named Missing in this pack.");
    fireEvent.change(input, { target: { value: original } });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Published raw values" })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "" } });
    await waitFor(() => expect(input).toHaveValue(""));
    const partialUrl = window.location.search;
    expect(partialUrl).not.toContain(`${slot.toLowerCase()}=`);
    fireEvent.change(input, { target: { value: other } });
    expect(screen.getByRole("status")).toHaveTextContent("is already selected. Choose a different profile for A or B.");
    expect(window.location.search).toBe(partialUrl);
    fireEvent.change(input, { target: { value: original } });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Published raw values" })).toBeInTheDocument();
  });

  it("keeps an MLB atlas family pair when the active Baseball tab is selected", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&family=team&a=nyy&b=bos");
    mockFamilyFetch(); render(<CompareExperience />);
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("team NYY"));
    expect(screen.getByLabelText("Profile B")).toHaveValue("team BOS");
    fireEvent.click(screen.getByRole("button", { name: "Baseball" }));
    expect(window.location.search).toBe("?pack=mlb_pitch&family=team&a=nyy&b=bos");
    expect(screen.getByLabelText("MLB atlas record type")).toHaveValue("team");
    expect(screen.getByLabelText("Profile A")).toHaveValue("team NYY");
  });

  it("keeps mixed legacy headers visible while withholding the comparison", async () => {
    window.history.replaceState(null, "", "/analytics/compare?pack=mlb_pitch&a=ff&b=nyy");
    mockFamilyFetch(); render(<CompareExperience />);
    await waitFor(() => expect(screen.getByText(/Choose two pitch types, two teams, or two count states/)).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "pitch type FF" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "team NYY" })).toBeInTheDocument();
    expect(screen.getByLabelText("MLB atlas record type")).toHaveValue("");
    expect(window.location.search).toBe("?pack=mlb_pitch&a=ff&b=nyy");
    expect(screen.queryByRole("table", { name: "Published raw values" })).not.toBeInTheDocument();
  });
});
