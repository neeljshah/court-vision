// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompareExperience } from "./CompareExperience";

const base = "/court-vision/analytics/compare/";
const start = "?pack=nba_players&a=alpha&b=beta&from=library#results";
const entries = ["Alpha", "Beta", "Gamma", "Delta"].map((entity, index) => ({
  entity, card_path: entity.toLowerCase() + ".png", key_numbers: { career_pts_per36: 10 + index },
}));
const gamma = { name: "Gamma", slug: "gamma", score: 0.9 };
const delta = { name: "Delta", slug: "delta", score: -0.9 };
const percentiles = { packs: { nba_players: { fields: { career_pts_per36: {} } } } };
const comparables = { packs: { nba_players: { entities: {
  alpha: { similar: [gamma], antipode: delta },
  beta: { similar: [gamma], antipode: delta },
} } } };

beforeEach(() => {
  window.history.replaceState({ source: "test" }, "", base + start);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: true,
    json: async () => url.includes("manifest") ? { entries } : url.includes("comparables") ? comparables : percentiles,
  })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

async function expectPair(a: string, b: string) {
  await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue(a));
  await waitFor(() => expect(screen.getByLabelText("Profile B")).toHaveValue(b));
  expect([...document.querySelectorAll(".compare-profile h2")].map(h => h.textContent)).toEqual([a, b]);
  const values = [...document.querySelectorAll(".compare-table tbody td strong")].map(el => Number(el.textContent));
  expect(values).toEqual([a, b].map(name => entries.find(entry => entry.entity === name)!.key_numbers.career_pts_per36));
  expect(window.location.pathname).toBe(base);
  expect(window.location.search).toBe(`?pack=nba_players&a=${a.toLowerCase()}&b=${b.toLowerCase()}&from=library`);
  expect(window.location.hash).toBe("#results");
  expect(window.history.state).toEqual({ source: "test" });
}

it.each([
  ["Alpha", "Gamma"], ["Alpha", "Delta"], ["Beta", "Gamma"], ["Beta", "Delta"],
])("applies both profiles for %s and %s, including Back and Forward", async (a, b) => {
  render(<CompareExperience />);
  await expectPair("Alpha", "Beta");
  const length = history.length;
  const action = screen.getByRole("link", { name: `Compare with ${a} (${b})` });
  fireEvent.click(action);
  await expectPair(a, b);
  expect(history.length).toBe(length + 1);
  expect(screen.getByRole("group", { name: "Comparison controls" })).toHaveFocus();
  fireEvent.click(screen.getByRole("link", { name: `Compare with ${a} (${b})` }));
  await expectPair(a, b);
  expect(history.length).toBe(length + 1);
  act(() => history.back());
  await expectPair("Alpha", "Beta");
  act(() => history.forward());
  await expectPair(a, b);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("leaves modified clicks and the current comparison alone", async () => {
  render(<CompareExperience />);
  await expectPair("Alpha", "Beta");
  const action = screen.getByRole("link", { name: "Compare with Alpha (Gamma)" });
  for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
    let cancelled = true;
    document.addEventListener("click", e => {
      cancelled = e.defaultPrevented;
      e.preventDefault();
    }, { once: true });
    fireEvent.click(action, { [modifier]: true });
    expect(cancelled).toBe(false);
  }
  await expectPair("Alpha", "Beta");
});
