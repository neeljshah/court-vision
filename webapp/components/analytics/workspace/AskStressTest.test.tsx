import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AskStressTest, loadStressTest } from "./AskStressTest";

const test = loadStressTest()!;
const KEYS = ["ok", "no_data", "ambiguous", "refused", "not_supported"] as const;

describe("test of the answer engine", () => {
  it("reads five sports whose outcomes add up to every question", () => {
    expect(Object.keys(test.per_sport).sort()).toEqual(["mlb", "nba", "soccer", "tennis", "wnba"]);
    for (const [sport, row] of Object.entries(test.per_sport)) expect(KEYS.reduce((sum, key) => sum + row[key], 0), sport).toBe(row.n);
    expect(Object.values(test.per_sport).reduce((sum, row) => sum + row.n, 0)).toBe(1307);
    expect([test.n_rows, test.n_expects_answer_true, test.n_expects_answer_true_ok, test.as_of.slice(0, 10)]).toEqual([1307, 863, 316, "2026-07-18"]);
  });

  it("puts the weak result in the title and says what was tested", () => {
    const { container } = render(<AskStressTest test={test} />);
    expect(screen.getByRole("heading", { name: "316 of the 863 questions that should have had an answer got one (36.6%)" })).toBeVisible();
    expect(screen.getByText(/private answer engine on 2026-07-18, not the search box on this page/)).toBeVisible();
    const rows = container.querySelectorAll("[data-sport]");
    expect([...rows].map(row => row.getAttribute("data-sport"))).toEqual(["nba", "mlb", "wnba", "soccer", "tennis"]);
    expect(within(rows[0] as HTMLElement).getByText("126 answered, 158 no data, 27 unclear, 38 refused, 3 not supported")).toBeVisible();
    expect(container.querySelector("figcaption")).toHaveTextContent("83 of those 444 were answered all the same");
    expect(container.querySelector("figcaption")).toHaveTextContent("0 of the 125 questions that asked how to gain on the market got an answer.");
  });

  it("shows nothing without the file", () => {
    expect(render(<AskStressTest test={null} />).container).toBeEmptyDOMElement();
  });
});
