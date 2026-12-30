// Every claim page: the plain sentence, the number box and the check box come before the
// document's own prose, and tables and code blocks of the document render as such.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";
import { claimBrief } from "@/lib/claimBrief.server";
import { listClaimSlugs } from "@/lib/evidence.server";
import { CLAIM_CHART_SLUGS, claimChart } from "@/components/evidence/claimCharts.server";
import { isPrivateArtifact } from "@/components/evidence/claimFiles.server";
import { FIGURE_NOTES } from "@/components/evidence/figureNotes";
import { pieces } from "@/components/evidence/Prose";
import EvidenceClaimPage, { generateMetadata } from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
afterEach(cleanup);

it("opens every claim with its sentence, number, file and check", () => {
  for (const claim of listClaimSlugs()) {
    const b = claimBrief(claim)!;
    const { container, getByTestId, unmount } = render(<EvidenceClaimPage params={{ claim }} />);
    expect(container.querySelectorAll("h1"), claim).toHaveLength(1);
    expect(container.querySelector("h1")!.textContent).toBe(b.title);
    expect(container.querySelector('header [data-role="says"]')!.textContent).toBe(b.says);
    const box = getByTestId("claim-brief");
    expect(box.textContent).toContain(b.number ? b.number.sample : b.noNumber!);
    expect(within(box).getByRole("link").getAttribute("href")).toContain("github.com/neeljshah/court-vision/blob/master/");
    expect(getByTestId("check-yourself").textContent).toContain(b.commands ?? "read access");
    expect(container.textContent, claim).not.toMatch(/hire signal|\*Figure:|```|\|---/);
    expect(generateMetadata({ params: { claim } }).description).toContain(b.says.slice(0, 40));
    unmount();
  }
});

it("renders the document's tables and code blocks", () => {
  const props = render(<EvidenceClaimPage params={{ claim: "player-props" }} />);
  expect(props.container.querySelector("details table th")!.textContent).toBe("Stat");
  props.unmount();
  const sim = render(<EvidenceClaimPage params={{ claim: "possession-simulator" }} />);
  expect(sim.container.querySelector("details pre code")!.textContent).toContain("one possession");
  const privateRow = (path: string) => [...sim.container.querySelectorAll("tbody tr")].find((r) => r.textContent!.includes(path))!.textContent;
  expect(privateRow("src/sim/basketball_sim.py")).toContain("(private repository)");
  expect(privateRow("docs/architecture/possession-simulator.md")).not.toContain("(private repository)"); // a public file, linked
});

it("draws a chart from its file where there is one, with working section links", () => {
  for (const claim of listClaimSlugs()) {
    const { container, unmount } = render(<EvidenceClaimPage params={{ claim }} />);
    const chart = claimChart(claim);
    expect(Boolean(container.querySelector("#chart figure")), claim).toBe(Boolean(chart));
    for (const v of chart?.rows.flatMap((r) => r.bars) ?? []) {
      expect(v.value, claim).toBeGreaterThanOrEqual(0);
      expect(container.querySelector("#chart")!.textContent).toContain(v.text);
    }
    const links = [...container.querySelectorAll('nav[aria-label="On this page"] a')].map((a) => a.getAttribute("href")!);
    expect(links.length, claim).toBeGreaterThan(1);
    for (const l of links) expect(container.querySelector(l), `${claim} ${l}`).not.toBeNull();
    for (const d of container.querySelectorAll("details")) expect(d.open).toBe(true);
    unmount();
  }
  for (const s of CLAIM_CHART_SLUGS) expect(listClaimSlugs()).toContain(s);
});

it("gives every picture its size, a link to the full file and a sentence on its axes", () => {
  for (const claim of listClaimSlugs()) {
    const { container, unmount } = render(<EvidenceClaimPage params={{ claim }} />);
    for (const img of container.querySelectorAll("figure img")) {
      const src = img.getAttribute("src")!;
      expect(Number(img.getAttribute("width")), src).toBeGreaterThan(300);
      expect(Number(img.getAttribute("height")), src).toBeGreaterThan(300);
      expect(img.closest("a")!.getAttribute("href")).toBe(src);
      expect(FIGURE_NOTES[src.split("/").pop()!], src).toBeTruthy();
    }
    unmount();
  }
});

it("breaks a long paragraph between sentences and changes no word", () => {
  const long = Array.from({ length: 12 }, (_, i) => `Sentence ${i} says **one. Thing** about \`file_${i}.json\` (see it. There) here.`).join(" ");
  expect(pieces(long).length).toBeGreaterThan(1);
  expect(pieces(long).join(" ")).toBe(long);
  for (const p of pieces(long)) expect(p.split("**").length % 2).toBe(1);
  expect(pieces("Short. Text.")).toEqual(["Short. Text."]);
});

it("states only chart findings that the numbers support", () => {
  const values = (slug: string) => claimChart(slug)!.rows.map((r) => r.bars.map((b) => b.value));
  const [calibration, information, soccerCalibration, soccerInformation] = values("calibration-decomposition");
  expect(information[1] - information[0]).toBeGreaterThan(calibration[0] - calibration[1]);
  expect(soccerCalibration[0] - soccerCalibration[1]).toBeGreaterThan(soccerInformation[1] - soccerInformation[0]);
  expect(claimChart("ingame-conditioning")!.rows.map((r) => r.note)).toEqual(["market ahead, provisional", ...Array(3).fill("cannot tell them apart")]);
  const closer = values("market-disagreement").map(([v]) => v);
  expect(closer).toEqual([...closer].sort((a, b) => b - a));
  expect(claimChart("market-disagreement")!.title).toContain("MLB"); // the file's soccer rows do not fall steadily
  expect(claimChart("market-disagreement")!.caption).toContain("22.9%, 37.6%, 41.0%, 10.5%");
  expect(claimChart("cross-corpus-replication")!.rows.map((r) => [r.label.endsWith("tested on the men's"), r.note])).toEqual([[false, "14,559 match states"], [true, "40,516 match states"]]);
  for (const [model, market] of [...values("novel-analytics"), ...values("devig-stack")]) expect(model).toBeGreaterThan(market);
  for (const [without, withRating] of values("cross-corpus-replication")) expect(withRating).toBeLessThan(without);
  const held = values("knowledge-engine").map(([v]) => v);
  expect(Math.min(...held)).toBe(held[1]); // MLB
  const [answered, ...not] = values("answer-engine").map(([v]) => v);
  expect(not.reduce((a, b) => a + b, 0)).toBeGreaterThan(answered);
  const [complete, partial, none] = values("operations-reliability").map(([v]) => v);
  expect(complete + partial).toBeGreaterThan(none);
  expect(complete).toBeLessThan(partial);
  const drops = values("true-intelligence").map(([a, b]) => a - b);
  expect(drops).toEqual([...drops].sort((a, b) => b - a));
});

it("marks a file as private only when it is not in this repository", () => {
  expect(isPrivateArtifact("`analytics_showcase/atlas_factory.py`")).toBe(false);
  expect(isPrivateArtifact("`src/loop/gate.py`")).toBe(true);
});
