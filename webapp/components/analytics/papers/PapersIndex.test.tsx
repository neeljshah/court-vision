import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import PapersIndex from "./PapersIndex";
import type { Paper } from "@/lib/analytics/papers";

const papers: Paper[] = [
  {
    slug: "nba-profile", title: "NBA profile", subtitle: "A published NBA description.", authors: ["CourtVision"], date: "2026-09-01",
    sport: "nba", keywords: ["shot profile"], abstract: "A short description of a published NBA measurement.",
    sections: [{ id: "method", heading: "Method", blocks: [{ type: "p", text: "Published method." }] }],
    evidence: [{ artifact: "nba.json", module: "nba-module", asOf: null, fields: ["value"] }], limitations: ["A limitation."], related: [],
  },
  {
    slug: "mlb-profile", title: "MLB profile", subtitle: "A published MLB description.", authors: ["CourtVision"], date: "2026-09-02",
    sport: "mlb", keywords: ["pitch mix"], abstract: "A short description of a published MLB measurement.",
    sections: [{ id: "method", heading: "Method", blocks: [{ type: "p", text: "Published method." }] }],
    evidence: [{ artifact: "mlb.json", module: "mlb-module", asOf: null, fields: ["value"] }], limitations: ["A limitation."], related: [],
  },
];
papers.push({ ...papers[1], slug: "mlb-counts", title: "MLB counts" }); // the keyword menu lists terms two papers share

describe("PapersIndex", () => {
  beforeEach(() => window.history.replaceState(null, "", "/analytics/papers/"));
  afterEach(() => window.history.replaceState(null, "", "/analytics/papers/"));

  it("restores valid URL filters and falls back from unknown values", async () => {
    window.history.replaceState(null, "", "/analytics/papers/?sport=nba&keyword=shot%20profile");
    const { unmount } = render(<PapersIndex papers={papers} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "NBA" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("button", { name: "NBA" })).toBeEnabled();
    expect(screen.getByLabelText("Keyword")).toHaveValue("shot profile");
    unmount();

    window.history.replaceState(null, "", "/analytics/papers/?sport=cricket&keyword=unknown");
    render(<PapersIndex papers={papers} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "All sports" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText("Keyword")).toHaveValue("any");
  });

  it("lists only keywords that at least two papers share", async () => {
    render(<PapersIndex papers={papers} />);
    const menu = await screen.findByLabelText("Keyword");
    expect([...menu.querySelectorAll("option")].map(option => option.textContent)).toEqual(["All keywords", "pitch mix"]);
  });

  it("disables filters during server rendering, then enables them after URL restoration", async () => {
    const markup = renderToString(<PapersIndex papers={papers} />);
    expect(markup).toMatch(/<button[^>]*disabled[^>]*>All sports/);
    expect(markup).toMatch(/<select[^>]*disabled/);
    expect(markup).toMatch(/<button[^>]*disabled[^>]*>Reset filters/);

    window.history.replaceState(null, "", "/analytics/papers/?sport=mlb&keyword=pitch%20mix");
    render(<PapersIndex papers={papers} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "MLB" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "MLB" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Keyword")).toHaveValue("pitch mix");
  });

  it("writes encoded keyword filters without disturbing unrelated URL state", async () => {
    window.history.replaceState({ preserved: true }, "", "/analytics/papers/?source=brief#filters");
    render(<PapersIndex papers={papers} />);
    await screen.findByLabelText("Keyword");
    fireEvent.click(screen.getByRole("button", { name: "MLB" }));
    fireEvent.change(screen.getByLabelText("Keyword"), { target: { value: "pitch mix" } });
    await waitFor(() => expect(window.location.search).toContain("keyword=pitch+mix"));
    const params = new URLSearchParams(window.location.search);
    expect(params.get("sport")).toBe("mlb");
    expect(params.get("keyword")).toBe("pitch mix");
    expect(params.get("source")).toBe("brief");
    expect(window.location.hash).toBe("#filters");
    expect(window.history.state).toEqual({ preserved: true });
  });

  it("restores filters on popstate and keeps Reset filters focused after an empty result", async () => {
    render(<PapersIndex papers={papers} />);
    await screen.findByLabelText("Keyword");
    fireEvent.click(screen.getByRole("button", { name: "NBA" }));
    fireEvent.change(screen.getByLabelText("Keyword"), { target: { value: "pitch mix" } });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("0 of 3 papers"));
    const reset = screen.getByRole("button", { name: "Reset filters" });
    reset.focus();
    fireEvent.click(reset);
    expect(reset).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("3 of 3 papers");

    window.history.replaceState(null, "", "/analytics/papers/?sport=mlb&keyword=pitch%20mix");
    fireEvent(window, new PopStateEvent("popstate"));
    await waitFor(() => expect(screen.getByRole("button", { name: "MLB" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText("Keyword")).toHaveValue("pitch mix");
  });

  it("filters to papers that read soccer data, beside the sport buttons, and keeps the choice in the URL", async () => {
    const cross: Paper = { ...papers[0], slug: "cross", title: "Cross paper", sport: "all", evidence: [{ ...papers[0].evidence[0], fields: ["sports.soccer_intl.n"] }] };
    const { unmount } = render(<PapersIndex papers={[...papers, cross]} />);
    const button = screen.getByRole("button", { name: "Covers soccer" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 4 papers");
    expect(screen.getByRole("link", { name: /Cross paper/ })).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get("covers")).toBe("soccer");
    unmount();
    render(<PapersIndex papers={[...papers, cross]} />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1 of 4 papers"));
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(screen.getByRole("status")).toHaveTextContent("4 of 4 papers");
    expect(window.location.search).toBe("");
  });

  it("shows the published-empty state without filter controls", () => {
    render(<PapersIndex papers={[]} />);
    expect(screen.getByText(/No papers are published yet/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Keyword")).not.toBeInTheDocument();
  });

  it("marks the start-here route with its responsive layout class", () => {
    render(<PapersIndex papers={papers} />);
    expect(screen.getByRole("region", { name: /A short route through the research record/ })).toHaveClass("paper-start");
  });
});
