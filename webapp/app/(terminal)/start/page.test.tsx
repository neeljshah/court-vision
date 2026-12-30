// /start/: five stops, one link each, and no figure that differs from CANONICAL_FIGURES.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import StartPage, { metadata } from "./page";
import { RETRACTED_FIGURE } from "../evidence/retractions/packetTable";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
afterEach(cleanup);

it("has one h1, five stops with one link each, and reads its figures from the canonical file", () => {
  const { container } = render(<StartPage />);
  expect(container.querySelectorAll("h1")).toHaveLength(1);
  const stops = [...container.querySelectorAll("ol > li")];
  expect(stops).toHaveLength(5);
  expect(stops.map((s) => [...s.querySelectorAll("a")].map((a) => a.getAttribute("href")))).toEqual([
    ["/analytics/calibration/"], ["/evidence/retractions/"], ["/soccer-tracking/"],
    [expect.stringContaining("soccer_ou25_holdout_CARD.md")], ["/evidence/"],
  ]);
  const root = join(process.cwd(), "..");
  const figs = JSON.parse(readFileSync(join(root, "docs/evidence/CANONICAL_FIGURES.json"), "utf-8")).figures;
  const f = figs.find((x: { key: string }) => x.key === "soccer_ou25_pregame_vs_close");
  for (const id of ["start-result", "start-expected"]) {
    for (const v of [f.model, f.close, f.gap]) expect(screen.getByTestId(id).textContent).toContain(v.toFixed(4));
  }
  expect(RETRACTED_FIGURE.test(container.textContent ?? "")).toBe(false);
  // After the stops: four kinds of work, two links each.
  expect(screen.getByTestId("by-role").querySelectorAll("a")).toHaveLength(8);
  // The command is the README's.
  expect(readFileSync(join(root, "README.md"), "utf-8")).toContain(container.querySelector("pre code")!.textContent!.split("\n").pop()!);
  expect(metadata.alternates?.canonical).toMatch(/\/start\/$/);
});
