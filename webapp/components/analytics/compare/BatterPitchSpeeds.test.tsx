// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { normalizeComparisonPack, type ComparisonEntity } from "@/lib/analytics/comparisonData";
import manifest from "../../../public/data/showcase/atlas_mlb_batters_manifest.json";
import { BatterPitchSpeeds } from "./BatterPitchSpeeds";
import { ComparisonResults } from "./ComparisonResults";

const pack = normalizeComparisonPack("mlb_batters", manifest, {}, {});
const a = pack.entities.find(e => e.slug === "aaron_judge")!;
const b = pack.entities.find(e => e.slug === "luis_arraez")!;
const file = "atlas_mlb_batters_manifest.json";

function show(values: ComparisonEntity["values"]) {
  render(<BatterPitchSpeeds a={{ ...a, values }} b={b} sourceHref={file} />);
  const first = screen.getByRole("group", { name: a.name });
  expect(screen.getByRole("group", { name: b.name })).toHaveTextContent("Span 14.2 mph");
  return first;
}

it("shows rounded release-speed intervals independently of cross-batter ranks", () => {
  const props = { a, b, pack, manifest: file, surface: "hard" as const, onSurfaceChange: () => undefined };
  const { rerender } = render(<ComparisonResults {...props} />);
  const panel = screen.getByRole("region", { name: "Pitch speeds faced" });
  expect(panel).toHaveTextContent("Snapshot through 2025-09-28");
  expect(panel).toHaveTextContent("2025 minimum of 300 pitches faced");
  expect(panel).toHaveTextContent("The atlas does not report how many speeds were recorded");
  expect(panel.querySelector("a")).toHaveAttribute("href", expect.stringContaining("/data/showcase/" + file));
  const [judge, arraez] = within(panel).getAllByRole("group");
  expect(judge).toHaveTextContent("A Aaron Judge");
  expect(judge).toHaveTextContent("2,715 pitches faced");
  expect(judge).toHaveTextContent(/P10 81.9.*Median 89.4.*P90 96.6.*Span 14.7 mph/);
  expect(arraez).toHaveTextContent(/P10 82.4.*Median 92.2.*P90 96.6.*Span 14.2 mph/);
  const [band, dot] = judge.querySelectorAll<HTMLElement>("[aria-hidden] > div");
  expect(parseFloat(band.style.left)).toBeCloseTo(27.6);
  expect(parseFloat(band.style.width)).toBeCloseTo(58.8);
  expect(parseFloat(dot.style.left)).toBeCloseTo(57.6);
  rerender(<ComparisonResults {...props} a={b} b={a} />);
  expect(within(panel).getAllByRole("group")[0]).toHaveTextContent(/A Luis Arraez.*Span 14.2 mph/);
  rerender(<ComparisonResults {...props} pack={{ ...pack, key: "nba_players" }} />);
  expect(screen.queryByRole("region", { name: "Pitch speeds faced" })).toBeNull();
});

it.each([null, undefined, "", "81.9", NaN, -1, Infinity, false])("does not infer a low endpoint from %j", low => {
  const row = show({ velo_seen_p10: low, velo_seen_p50: 90, velo_seen_p90: 95 });
  expect(row).toHaveTextContent(/Pitch count unavailable.*P10 Unavailable.*Median 90.0.*P90 95.0.*Span Unavailable/);
  expect(row.querySelector("[aria-hidden]")).toBeNull();
});

it("keeps equal endpoints and a zero span without inventing a median", () => {
  const row = show({ velo_seen_p10: 88, velo_seen_p50: null, velo_seen_p90: 88 });
  expect(row).toHaveTextContent(/Median Unavailable.*Span 0.0 mph/);
  expect(row.querySelector("[aria-hidden]")?.childElementCount).toBe(1);
});

it.each([[96, null, 80], [85, 84, 94], [80, 95, 94]])("suppresses inconsistent ranges %s / %s / %s", (low, median, high) => {
  const row = show({ velo_seen_p10: low, velo_seen_p50: median, velo_seen_p90: high });
  expect(row).toHaveTextContent("Span Unavailable");
  expect(row).toHaveTextContent("out of order");
  expect(row.querySelector("[aria-hidden]")).toBeNull();
});

it("expands the shared scale for speeds outside today's endpoints without clipping", () => {
  const row = show({ velo_seen_p10: 70, velo_seen_p50: 100, velo_seen_p90: 120 });
  expect(row.querySelector("[aria-hidden]")?.firstElementChild).toHaveStyle({ left: "0%", width: "100%" });
  expect(row.querySelector("[aria-hidden]")?.lastElementChild).toHaveStyle({ left: "60%" });
  const other = screen.getByRole("group", { name: b.name });
  expect(parseFloat(other.querySelector<HTMLElement>("[aria-hidden] > div")!.style.left)).toBeCloseTo(24.8);
});

it.each([undefined, 300])("keeps separate cutoffs and avoids copying an invalid eligibility rule %j", floors => {
  render(<BatterPitchSpeeds a={{ ...a, asOf: "2025-08-01", floors: floors as string | undefined }} b={b} sourceHref={file} />);
  expect(screen.getByRole("group", { name: a.name })).toHaveTextContent("Snapshot through 2025-08-01");
  expect(screen.getByRole("group", { name: b.name })).toHaveTextContent("Snapshot through 2025-09-28");
  expect(screen.queryByText(/minimum of 300/)).toBeNull();
});
