import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import CommandPalette from "./CommandPalette";

const push = vi.fn();
const fetchMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function response(records: unknown[]) {
  return Promise.resolve({ ok: true, json: () => Promise.resolve({ records }) });
}
function openPalette() {
  window.dispatchEvent(new CustomEvent("cv-open-palette"));
  return screen.findByRole("dialog", { name: "Search CourtVision" });
}

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  // jsdom has no layout: cmdk scrolls the selected item into view once focus is in the list.
  Element.prototype.scrollIntoView = () => {};
});

beforeEach(() => {
  // Re-stubbed per test: a test may call vi.unstubAllGlobals().
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  // cmdk scrolls the selected item into view on reopen; jsdom has no layout.
  Element.prototype.scrollIntoView = vi.fn();
  push.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("CommandPalette", () => {
  it("adds the new page destinations to the lazy corpus", async () => {
    fetchMock.mockReturnValue(response([]));
    render(<CommandPalette />);
    await openPalette();
    expect(await screen.findByText("Measurement lab")).toBeInTheDocument();
    expect(screen.getByText("Compare profiles")).toBeInTheDocument();
    expect(screen.getByText("Chart gallery")).toBeInTheDocument();
  });

  it("scopes fuzzy hits before applying the result limit", async () => {
    const modules = Array.from({ length: 31 }, (_, index) => ({ id: `module-${index}`, title: `Archive module ${index}`, subtitle: "module", href: `/analytics/m/${index}`, type: "module", keywords: ["archive"] }));
    fetchMock.mockReturnValue(response([...modules, { id: "entity-archive", title: "Archive entity", subtitle: "entity", href: "/analytics/player/archive", type: "entity", keywords: ["archive"] }]));
    render(<CommandPalette />);
    await openPalette();
    const input = screen.getByRole("combobox", { name: "Search CourtVision" });
    fireEvent.change(input, { target: { value: "archive" } });
    await screen.findByText("Archive module 0");
    fireEvent.click(screen.getByRole("button", { name: "Entities" }));
    await waitFor(() => expect(screen.getByText("Archive entity")).toBeInTheDocument());
    expect(screen.queryByText("Archive module 0")).not.toBeInTheDocument();
  });

  it("lists entities or modules under their scope before anything is typed", async () => {
    fetchMock.mockReturnValue(response([
      { id: "m", title: "Zeta module", subtitle: "module", href: "/analytics/m/zeta", type: "module", keywords: [] },
      { id: "e", title: "Zeta entity", subtitle: "entity", href: "/analytics/players/zeta", type: "entity", keywords: [] },
    ]));
    render(<CommandPalette />);
    await openPalette();
    await screen.findByText("Chart gallery");
    expect(screen.queryByText("Zeta entity")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entities" }));
    expect(await screen.findByText("Zeta entity")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modules" }));
    expect(await screen.findByText("Zeta module")).toBeInTheDocument();
    expect(screen.queryByText("No results.")).not.toBeInTheDocument();
  });

  it("does not open the first result when Enter is pressed on a scope button", async () => {
    fetchMock.mockReturnValue(response([{ id: "module-0", title: "Archive module 0", subtitle: "module", href: "/analytics/m/0", type: "module", keywords: ["archive"] }]));
    render(<CommandPalette />);
    await openPalette();
    const input = screen.getByRole("combobox", { name: "Search CourtVision" });
    fireEvent.change(input, { target: { value: "archive" } });
    await screen.findByText("Archive module 0");
    fireEvent.keyDown(screen.getByRole("button", { name: "Entities" }), { key: "Enter" });
    expect(push).not.toHaveBeenCalled();
    expect(input).toBeInTheDocument();
  });

  it("matches unaccented surnames and ranks the actual surname ahead of fuzzy hits", async () => {
    const player = (id: string, title: string) => ({
      id, title, subtitle: "MLB batters", href: "/analytics/players/mlb_batters/" + id, type: "entity", keywords: ["mlb"],
    });
    fetchMock.mockReturnValue(response([
      player("andy_ib_ez", "Andy Ib\u00e1\u00f1ez"),
      player("yanquiel_fern_ndez", "Yanquiel Fern\u00e1ndez"),
      player("teoscar_hern_ndez", "Teoscar Hern\u00e1ndez"),
    ]));
    render(<CommandPalette />);
    await openPalette();
    const input = screen.getByRole("combobox", { name: "Search CourtVision" });
    fireEvent.change(input, { target: { value: "IBANEZ" } });
    expect(await screen.findByText("Andy Ib\u00e1\u00f1ez")).toBeVisible();
    fireEvent.change(input, { target: { value: "Hernandez" } });
    expect(screen.getAllByRole("option")[0]).toHaveTextContent("Teoscar Hern\u00e1ndez");
    fireEvent.change(input, { target: { value: "Iba\u0301n\u0303" } });
    expect(screen.getByText("Andy Ib\u00e1\u00f1ez")).toBeVisible();
  });

  it("retries a failed lazy fetch", async () => {
    fetchMock.mockReturnValueOnce(Promise.reject(new Error("offline"))).mockReturnValueOnce(response([]));
    render(<CommandPalette />);
    await openPalette();
    expect(await screen.findByText(/Search unavailable/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Chart gallery")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("hands focus back to the element that opened it when Escape closes it", async () => {
    fetchMock.mockReturnValue(response([]));
    render(<><button type="button">Open search</button><a href="#top">Top link</a><CommandPalette /></>);
    const trigger = screen.getByRole("button", { name: "Open search" });
    trigger.focus();
    await openPalette();
    // Radix moves focus into the dialog (the combobox) while it is open.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Search CourtVision" })));
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(document.activeElement).toBe(trigger));

    // A later open from the "/" shortcut (the impl's own listener) returns to that opener too.
    const link = screen.getByRole("link", { name: "Top link" });
    link.focus();
    fireEvent.keyDown(window, { key: "/" });
    await screen.findByRole("dialog", { name: "Search CourtVision" });
    await waitFor(() => expect(document.activeElement).not.toBe(link));
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(document.activeElement).toBe(link));
  });

  it("full-loads a cross-group result and soft-navigates a same-group one", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, pathname: "/desk/", assign });
    fetchMock.mockReturnValue(response([
      { id: "a", title: "Zeta analytics", subtitle: "x", href: "/analytics/zeta/", type: "module", keywords: ["zeta"] },
      { id: "c", title: "Zeta tracking", subtitle: "x", href: "/tracking", type: "page", keywords: ["zeta"] },
      { id: "b", title: "Zeta desk", subtitle: "x", href: "/desk/zeta/", type: "module", keywords: ["zeta"] },
    ]));
    render(<CommandPalette />);
    await openPalette();
    fireEvent.change(screen.getByRole("combobox", { name: "Search CourtVision" }), { target: { value: "zeta" } });
    fireEvent.click(await screen.findByText("Zeta analytics"));
    expect(assign).toHaveBeenCalledWith("/analytics/zeta/");
    // A plain HTML page in public/ gets a full load even from its own route group.
    await openPalette();
    fireEvent.change(screen.getByRole("combobox", { name: "Search CourtVision" }), { target: { value: "zeta" } });
    fireEvent.click(await screen.findByText("Zeta tracking"));
    expect(assign).toHaveBeenLastCalledWith("/tracking/");
    expect(push).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("opens with the slash key and with Ctrl+K", async () => {
    fetchMock.mockReturnValue(response([]));
    render(<CommandPalette />);
    expect(screen.queryByRole("dialog", { name: "Search CourtVision" })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "/" });
    expect(await screen.findByRole("dialog", { name: "Search CourtVision" })).toBeInTheDocument();
    // Ctrl+K toggles: once to close the palette the slash opened, once to reopen it.
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Search CourtVision" })).not.toBeInTheDocument());
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(await screen.findByRole("dialog", { name: "Search CourtVision" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Search CourtVision" })).not.toBeInTheDocument());
  });

  it("lists site pages, papers and findings but not redirect stubs, and puts an exact title first", async () => {
    fetchMock.mockReturnValue(response([
      { id: "site-paper-trading", title: "Paper record", subtitle: "Site page", href: "/paper-trading", type: "page", keywords: ["paper record"] },
      { id: "site-evidence-retractions", title: "Retraction record", subtitle: "Site page", href: "/evidence/retractions", type: "page", keywords: ["retraction record"] },
      { id: "page-calibration", title: "Calibration reliability", subtitle: "Inspector", href: "/analytics/calibration", type: "page", keywords: ["calibration"] },
      { id: "module-calibration-stability", title: "Calibration Stability", subtitle: "Module", href: "/analytics/m/calibration_stability", type: "module", keywords: ["calibration"] },
      { id: "module-calibration", title: "Calibration", subtitle: "Module", href: "/analytics/m/calibration", type: "module", keywords: ["calibration"] },
      { id: "module-retraction-count", title: "Mechanism retraction count", subtitle: "Module", href: "/analytics/m/retraction_count", type: "module", keywords: ["retraction", "ledger"] },
      { id: "finding-verdict-flips", title: "Verdict flips", subtitle: "Finding", href: "/analytics/findings/verdict-flips", type: "finding", keywords: ["retraction", "verdict"] },
      { id: "paper-how-to-read", title: "How to read a CourtVision paper", subtitle: "Working paper", href: "/analytics/papers/how-to-read-a-courtvision-paper", type: "module", keywords: ["paper"] },
    ]));
    render(<CommandPalette />);
    await openPalette();
    const input = screen.getByRole("combobox", { name: "Search CourtVision" });
    const titles = () => screen.getAllByRole("option").map((option) => option.querySelector(".serif")?.textContent);

    await screen.findByText("Paper record");
    expect(titles()).toEqual(expect.arrayContaining(["Paper record", "Retraction record", "Verdict flips", "Research papers"]));
    expect(screen.queryByText("Page moved")).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "calibration" } });
    await waitFor(() => expect(titles()[0]).toBe("Calibration"));
    // Groups stay intact on screen: the group holding the exact match renders first, so its sibling follows it.
    expect(titles().slice(0, 3)).toEqual(["Calibration", "Calibration Stability", "Calibration reliability"]);

    fireEvent.change(input, { target: { value: "retraction" } });
    await waitFor(() => expect(titles()[0]).toBe("Retraction record"));
    expect(titles()).toContain("Mechanism retraction count");

    fireEvent.change(input, { target: { value: "paper" } });
    await waitFor(() => expect(titles()).toContain("How to read a CourtVision paper"));
  });

  it("names three starting points when nothing matches", async () => {
    fetchMock.mockReturnValue(response([{ id: "a", title: "Zeta module", subtitle: "x", href: "/analytics/m/zeta", type: "module", keywords: ["zeta"] }]));
    render(<CommandPalette />);
    await openPalette();
    await screen.findByText("Chart gallery");
    fireEvent.change(screen.getByRole("combobox", { name: "Search CourtVision" }), { target: { value: "qqzzxx" } });
    expect(await screen.findByRole("status")).toHaveTextContent('No results for "qqzzxx". Three good starting points:');
    const titles = screen.getAllByRole("option").map((option) => option.querySelector(".serif")?.textContent);
    expect(titles).toEqual(["Calibration", "Retractions", "Paper record"]);
    expect(screen.queryByText("No results.")).not.toBeInTheDocument();
  });
});
