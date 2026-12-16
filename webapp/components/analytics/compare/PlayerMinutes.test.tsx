// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { normalizeComparisonPack, type ComparisonEntity } from "@/lib/analytics/comparisonData";
import playerManifest from "../../../public/data/showcase/atlas_nba_manifest.json";
import entityPercentiles from "../../../public/data/showcase/entity_percentiles.json";
import { ComparisonResults } from "./ComparisonResults";
import { PlayerMinutes } from "./PlayerMinutes";

vi.mock("next/link", () => ({ default: ({ children, prefetch: _prefetch, ...props }: React.ComponentProps<"a"> & { prefetch?: boolean }) => <a {...props}>{children}</a> }));

const pack = normalizeComparisonPack("nba_players", playerManifest, entityPercentiles, {});
const player = (slug: string) => pack.entities.find(e => e.slug === slug)!;
const title = "Minutes per recorded game";

it("puts observed minutes on a shared scale without adding a ranked measurement", () => {
  const a = player("tyrese_maxey"), b = player("jordan_mclaughlin");
  const props = { pack, manifest: "atlas_nba_manifest.json", surface: "hard" as const, onSurfaceChange: () => undefined };
  const { rerender } = render(<ComparisonResults {...props} a={a} b={b} />);
  const panel = screen.getByRole("region", { name: title });
  const groups = within(panel).getAllByRole("group");
  expect(panel).toHaveTextContent("Snapshot through 2026-04-12");
  expect(panel).toHaveTextContent("game rows with positive minutes");
  expect(within(panel).getByText("Player totals (JSON)").getAttribute("href")).toMatch(/\/data\/showcase\/atlas_nba_manifest.json$/);
  expect(groups[0]).toHaveTextContent("37.8 min");
  expect(groups[0]).toHaveTextContent("6,991.8 minutes / 185 games / 3 seasons");
  expect(groups[1]).toHaveTextContent("8.4 min");
  expect(groups[1]).toHaveTextContent("1,224.2 minutes / 146 games / 3 seasons");
  const bar = groups[0].querySelector<HTMLElement>('[aria-hidden] span')!;
  expect(parseFloat(bar.style.width)).toBeCloseTo(6991.8 / 185 / 48 * 100);
  expect(groups[0].querySelector("i")).toHaveStyle({ left: "75%" });
  expect(screen.getAllByRole("rowheader")).toHaveLength(9);
  expect(within(screen.getByRole("region", { name: "Percentile ladder" })).getAllByRole("article")).toHaveLength(9);
  rerender(<ComparisonResults {...props} a={b} b={a} />);
  expect(within(panel).getAllByRole("group")[0]).toHaveTextContent("8.4 min");
  rerender(<ComparisonResults {...props} pack={{ ...pack, key: "nba_teams" }} a={a} b={b} />);
  expect(screen.queryByRole("region", { name: title })).toBeNull();
});

it("rounds decimal half ties up and retains one-season samples and different cutoffs", () => {
  const { rerender } = render(<PlayerMinutes a={player("jusuf_nurkic")} b={player("james_wiseman")} sourceHref="raw.json" />);
  expect(screen.getByText("25.2 min")).toBeVisible();
  expect(screen.getByText("17.0 min")).toBeVisible();
  const b = { ...player("tyrese_maxey"), asOf: "2025-02-10" };
  rerender(<PlayerMinutes a={player("nolan_traore")} b={b} sourceHref="raw.json" />);
  const [first, second] = screen.getAllByRole("group");
  expect(first).toHaveTextContent("1,111.0 minutes / 50 games / 1 season / Snapshot through 2026-04-12");
  expect(second).toHaveTextContent("Snapshot through 2025-02-10");
});

it("omits the scale and marker explanation when neither average is available", () => {
  const a = { ...player("tyrese_maxey"), values: { career_games: 185 } };
  const b = { ...player("nolan_traore"), values: { career_minutes: 1111 } };
  const { container } = render(<PlayerMinutes a={a} b={b} sourceHref="raw.json" />);
  expect(screen.getAllByText("Unavailable")).toHaveLength(2);
  expect(container).toHaveTextContent("Minutes unavailable / 185 games");
  expect(container).toHaveTextContent("1,111.0 minutes / Games unavailable");
  expect(container.querySelector("[aria-hidden]")).toBeNull();
  expect(container).not.toHaveTextContent("vertical mark");
});

it.each([
  [null, 10], [undefined, 5], [0, 2], [-3, 2], ["80", 2], [Infinity, 1],
  [80, 0], [80, -2], [80, 1.5], [80, "2"], [80, NaN], [80, null],
])("withholds the average for %s minutes and %s games without losing the other row", (minutes, games) => {
  const a: ComparisonEntity = { name: "Alpha", slug: "a", percentiles: {}, values: { career_minutes: minutes, career_games: games } };
  render(<PlayerMinutes a={a} b={player("nolan_traore")} sourceHref="raw.json" />);
  const row = screen.getByRole("group", { name: "Alpha" });
  expect(row).toHaveTextContent("Unavailable");
  expect(row).toHaveTextContent("Seasons unavailable / Cutoff unavailable");
  expect(row.querySelector("[aria-hidden]")).toBeNull();
  if (minutes === 0) expect(row).toHaveTextContent("0.0 minutes / 2 games");
  if (games === 0) expect(row).toHaveTextContent("80.0 minutes / 0 games");
  expect(screen.getByText("22.2 min")).toBeVisible();
});
