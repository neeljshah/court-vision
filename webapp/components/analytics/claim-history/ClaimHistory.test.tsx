import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClaimHistory } from "./ClaimHistory";
import type { ClaimHistoryLedger } from "@/lib/analytics/claimHistory";

function ledger(): ClaimHistoryLedger {
  const families = Array.from({ length: 26 }, (_, index) => ({
    sport: index % 2 ? "mlb" : "basketball_nba",
    hypothesis: index === 0 ? "undated_family" : `family_${index}`,
    currentStatus: index % 2 ? "verified" : "null",
    verdictSequence: [index % 2 ? "CONFIRMED_LOCAL" : "NULL_LOCAL"],
    flipped: index === 3,
    history: [{ verdict: index % 2 ? "CONFIRMED_LOCAL" : "NULL_LOCAL", status: index % 2 ? "verified" : "null", runTs: index === 0 ? null : "2026-07-01T00:00:00Z", corpus: index === 0 ? "published_corpus_run_2026_07_distinguishing_suffix" : "published_corpus", n: 30, effect: 1.25 }],
  }));
  return { families, flippedFamilies: families.filter(family => family.flipped), runCount: 26, undatedRunCount: 1, asOf: null, byStatus: { null: 13, verified: 13 } };
}

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
afterEach(() => {
  window.history.replaceState(null, "", "/");
  if (originalScrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: originalScrollIntoView });
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
});

function mockScrollIntoView() {
  const scrollIntoView = vi.fn();
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
  return scrollIntoView;
}

function activateLink(element: HTMLElement, options: MouseEventInit = {}, handled = false) {
  let defaultPrevented = false;
  // Observe the component's decision before canceling navigation unsupported by JSDOM.
  document.addEventListener("click", event => {
    defaultPrevented = event.defaultPrevented;
    event.preventDefault();
  }, { once: true });
  fireEvent.click(element, options);
  expect(defaultPrevented).toBe(handled);
}

describe("ClaimHistory", () => {
  it("filters the family count", () => {
    render(<ClaimHistory ledger={ledger()} />);
    expect(screen.getByText("26 of 26 families")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "mlb" } });
    expect(screen.getByText("13 of 26 families")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Changed verdict only"));
    expect(screen.getByText("1 of 26 families")).toBeInTheDocument();
  });

  it("expands source-ordered history with the undated label", () => {
    render(<ClaimHistory ledger={ledger()} />);
    fireEvent.click(screen.getByRole("button", { name: /undated family/i }));
    const table = screen.getByRole("table", { name: /rerun history for undated family/i });
    expect(within(table).getByText("run date not recorded")).toBeInTheDocument();
    expect(within(table).getByText("unit not recorded")).toBeInTheDocument();
  });

  it("labels every stacked history cell for phone readers", () => {
    render(<ClaimHistory ledger={ledger()} />);
    fireEvent.click(screen.getByRole("button", { name: /undated family/i }));
    const table = screen.getByRole("table", { name: /rerun history for undated family/i });
    const labels = Array.from(table.querySelectorAll("td[data-label]")).map((cell) => cell.getAttribute("data-label"));
    for (const label of ["Verdict", "Status", "Run date", "Corpus", "n", "Published effect"]) expect(labels).toContain(label);
    const unlabeled = Array.from(table.querySelectorAll("tbody td")).filter((cell) => !cell.getAttribute("data-label"));
    expect(unlabeled).toHaveLength(0);
  });

  it("counts all matching entries before pagination, including repeated timestamps and missing dates", () => {
    const data = ledger();
    data.families[25].history.push({ ...data.families[25].history[0] }, { ...data.families[0].history[0] });
    data.runCount += 2;
    data.undatedRunCount += 1;
    render(<ClaimHistory ledger={data} />);
    const summary = screen.getByRole("status");
    expect(summary).toHaveTextContent("1 with multiple runs");
    expect(summary).toHaveTextContent("Undated runs 2 of 28");
    expect(screen.queryByRole("button", { name: /family 25/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show more families" }));
    expect(summary).toHaveTextContent("Undated runs 2 of 28");
    const multiple = screen.getByLabelText("Multiple runs only");
    fireEvent.click(multiple);
    expect(summary).toHaveTextContent("1 of 26 families");
    expect(summary).toHaveTextContent("Undated runs 1 of 3");
    expect(screen.getByRole("button", { name: /family 25.*3 runs/i })).toBeVisible();
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "basketball_nba" } });
    expect(summary).toHaveTextContent("0 of 26 families");
    expect(summary).not.toHaveTextContent("Undated runs");
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "all" } });
    fireEvent.click(multiple);
    expect(screen.queryByRole("button", { name: /family 25/i })).toBeNull();
    expect(screen.queryByText(/snapshot/i)).toBeNull();
  });

  it("shows the next family window", () => {
    render(<ClaimHistory ledger={ledger()} />);
    expect(screen.queryByRole("button", { name: /family 25/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show more families" }));
    expect(screen.getByRole("button", { name: /family 25/i })).toBeInTheDocument();
  });

  it("finds a canonical family id beyond the first window, ignoring case and surrounding whitespace", () => {
    render(<ClaimHistory ledger={ledger()} />);
    expect(screen.queryByRole("button", { name: /family 25/i })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "  CLAIM-FAMILY-MLB-FAMILY_25  " } });
    expect(screen.getByText("1 of 26 families")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /family 25/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "claim-family-mlb-absent" } });
    expect(screen.getByText("0 of 26 families")).toBeInTheDocument();
  });

  it("intersects canonical id search with sport, status, and changed-verdict filters", () => {
    render(<ClaimHistory ledger={ledger()} />);
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "claim-family-mlb-family_3" } });
    expect(screen.getByText("1 of 26 families")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "basketball_nba" } });
    expect(screen.getByText("0 of 26 families")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "mlb" } });
    fireEvent.change(screen.getByLabelText("Current status filter"), { target: { value: "null" } });
    expect(screen.getByText("0 of 26 families")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Current status filter"), { target: { value: "verified" } });
    fireEvent.click(screen.getByLabelText("Changed verdict only"));
    expect(screen.getByText("1 of 26 families")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "claim-family-mlb-family_25" } });
    expect(screen.getByText("0 of 26 families")).toBeInTheDocument();
  });

  it("materializes, scrolls to, and focuses a deep-linked family beyond the first page", async () => {
    const scrollIntoView = mockScrollIntoView();
    window.history.replaceState(null, "", "#claim-family-mlb-family_25");
    render(<ClaimHistory ledger={ledger()} />);

    const target = screen.getByRole("button", { name: /family 25/i });
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" }));
    expect(target).toHaveAttribute("aria-expanded", "true");
    expect(target).toHaveFocus();
  });

  it("resets filters and scrolls to a hash target hidden by the current filter", async () => {
    const scrollIntoView = mockScrollIntoView();
    render(<ClaimHistory ledger={ledger()} />);
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "mlb" } });
    fireEvent.click(screen.getByLabelText("Multiple runs only"));
    window.history.replaceState(null, "", "#claim-family-basketball_nba-family_24");
    fireEvent(window, new HashChangeEvent("hashchange"));

    const target = screen.getByRole("button", { name: /family 24/i });
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" }));
    expect(screen.getByLabelText("Sport filter")).toHaveValue("all");
    expect(screen.getByLabelText("Multiple runs only")).not.toBeChecked();
    expect(target).toHaveAttribute("aria-expanded", "true");
  });

  it("does not scroll for an invalid hash", () => {
    const scrollIntoView = mockScrollIntoView();
    window.history.replaceState(null, "", "#claim-family-missing");
    render(<ClaimHistory ledger={ledger()} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it.each(["fragment", "absolute", "keyboard"])("reopens a filtered family when its current %s link is activated again", async kind => {
    const scrollIntoView = mockScrollIntoView();
    const hash = "#claim-family-mlb-family_25";
    window.history.replaceState(null, "", `/analytics/the-loop/?source=recent${hash}`);
    const href = kind === "absolute" ? window.location.href : hash;
    render(<><a href={href}><span>Recent verdict</span></a><ClaimHistory ledger={ledger()} /></>);
    expect(screen.getByRole("button", { name: /family 25/i })).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "zz-nothing-matches" } });
    fireEvent.change(screen.getByLabelText("Sport filter"), { target: { value: "basketball_nba" } });
    fireEvent.change(screen.getByLabelText("Current status filter"), { target: { value: "null" } });
    fireEvent.click(screen.getByLabelText("Changed verdict only"));
    fireEvent.click(screen.getByLabelText("Multiple runs only"));
    expect(screen.queryByRole("button", { name: /family 25/i })).not.toBeInTheDocument();
    scrollIntoView.mockClear();
    activateLink(screen.getByText("Recent verdict"), { detail: kind === "keyboard" ? 0 : 1 }, true);
    await waitFor(() => expect(screen.getByLabelText("Search families")).toHaveValue(""));
    const target = screen.getByRole("button", { name: /family 25/i });
    expect(target).toHaveAttribute("aria-expanded", "true");
    expect(target).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(screen.getByLabelText("Sport filter")).toHaveValue("all");
    expect(screen.getByLabelText("Current status filter")).toHaveValue("all");
    expect(screen.getByLabelText("Changed verdict only")).not.toBeChecked();
    expect(screen.getByLabelText("Multiple runs only")).not.toBeChecked();
    expect(window.location.hash).toBe(hash);
    expect(window.location.search).toBe("?source=recent");
  });

  it.each([
    { name: "control click", event: { ctrlKey: true } },
    { name: "command click", event: { metaKey: true } },
    { name: "shift click", event: { shiftKey: true } },
    { name: "alt click", event: { altKey: true } },
    { name: "middle click", event: { button: 1 } },
    { name: "new tab", target: "_blank" },
    { name: "download", download: "history" },
    { name: "other path", href: "/analytics/other/#claim-family-mlb-family_25" },
    { name: "other search", href: "?other=1#claim-family-mlb-family_25" },
    { name: "other origin", href: "https://example.com/#claim-family-mlb-family_25" },
    { name: "different family", href: "#claim-family-basketball_nba-family_24" },
    { name: "invalid family", href: "#claim-family-missing" },
    { name: "unrelated section", href: "#method" },
  ])("keeps filters for $name", ({ event, target, download, href }) => {
    const scrollIntoView = mockScrollIntoView();
    const hash = "#claim-family-mlb-family_25";
    window.history.replaceState(null, "", `/analytics/the-loop/${hash}`);
    render(<><a href={href || hash} target={target} download={download}>Other activation</a><ClaimHistory ledger={ledger()} /></>);
    fireEvent.change(screen.getByLabelText("Search families"), { target: { value: "zz-nothing-matches" } });
    scrollIntoView.mockClear();
    activateLink(screen.getByRole("link", { name: "Other activation" }), event);
    expect(screen.getByLabelText("Search families")).toHaveValue("zz-nothing-matches");
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
