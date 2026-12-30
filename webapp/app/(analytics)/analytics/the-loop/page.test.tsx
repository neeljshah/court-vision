import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TheLoopPage from "./page";

describe("TheLoopPage", () => {
  it("distinguishes repeated runs from changed verdicts in the published scoreboard", () => {
    const { container } = render(<TheLoopPage />);
    expect(screen.getByText(/families changed status across runs/)).toBeVisible();
    expect(container).toHaveTextContent("25 families have multiple recorded runs. Of those, 5 changed verdict.");
    expect(container).not.toHaveTextContent("more than one recorded verdict");
    const ledger = within(screen.getByRole("region", { name: "Claim family ledger" }));
    const summary = ledger.getByRole("status");
    expect(ledger.getByText(/snapshot 2026-07-11/)).toBeVisible();
    expect(ledger.getByRole("link", { name: "published scoreboard" })).toHaveAttribute(
      "href", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/fwd_claim_scoreboard.json`,
    );
    expect(summary).toHaveTextContent("25 with multiple runs");
    expect(summary).toHaveTextContent("Undated runs 142 of 287");
    fireEvent.click(ledger.getByLabelText("Multiple runs only"));
    expect(summary).toHaveTextContent("25 of 259 families");
    expect(summary).toHaveTextContent("Undated runs 41 of 53");
    expect(ledger.getAllByRole("article")).toHaveLength(25);
    fireEvent.click(ledger.getByLabelText("Changed verdict only"));
    expect(summary).toHaveTextContent("5 of 259 families");
    expect(summary).toHaveTextContent("Undated runs 9 of 12");
    expect(ledger.getAllByRole("article")).toHaveLength(5);
  });

  it("renders the rerun ledger and all published flip links", () => {
    render(<TheLoopPage />);
    expect(screen.getByRole("heading", { name: "Claim family ledger" })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "View full history" });
    expect(links).toHaveLength(5);
    expect(links.every(link => link.getAttribute("href")?.startsWith("#claim-family-"))).toBe(true);
  });
});
