import { PAPER_OPENINGS } from "@/components/analytics/papers/paperOpenings";
import { keyFigure } from "@/components/analytics/papers/PaperKeyFigure";
import { paperCardBars } from "@/components/analytics/papers/paperCardBars";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PapersIndex from "@/components/analytics/papers/PapersIndex";
import { loadPapers } from "@/lib/analytics/papers.server";
import { SPORT_LABELS, paperSports } from "@/lib/analytics/papers";
import PapersIndexPage from "./page";

describe("PapersIndexPage", () => {
  it("lists one card per published paper", () => {
    const papers = loadPapers();
    const { container } = render(<PapersIndexPage />);
    const cards = container.querySelectorAll("a.paper-card");
    expect(cards).toHaveLength(papers.length);
    expect(screen.getByRole("status")).toHaveTextContent(`${papers.length} of ${papers.length}`);
    papers.forEach(paper => {
      expect(screen.getByRole("heading", { name: paper.title })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: paper.title }).closest("a"))
        .toHaveAttribute("href", expect.stringMatching(new RegExp(`/analytics/papers/${paper.slug}/?$`)));
    });
  });

  it("puts the sample paper's own date, sport, reading time and artifact count on its card", () => {
    const paper = loadPapers().find(entry => entry.slug === "how-to-read-a-courtvision-paper");
    expect(paper).toBeDefined();
    render(<PapersIndexPage />);
    const card = screen.getByRole("heading", { name: paper!.title }).closest("a") as HTMLElement;
    expect(card.textContent).toContain(paper!.date);
    expect(card.textContent).toContain(SPORT_LABELS[paper!.sport]);
    expect(card.textContent).toContain(`${paper!.evidence.length} artifacts`);
    expect(card.textContent).toContain(PAPER_OPENINGS[paper!.slug].found);
    expect(document.querySelectorAll(".paper-card-abstract")).toHaveLength(loadPapers().length);
    for (const line of document.querySelectorAll(".paper-card-abstract")) expect(line.textContent).not.toMatch(/\.\.\.$/);
  });

  it("draws a small bar picture on every card from the paper's own key figure", () => {
    const papers = loadPapers();
    const { container } = render(<PapersIndexPage />);
    expect(container.querySelectorAll(".paper-card-fig")).toHaveLength(papers.length);
    for (const paper of papers) {
      const full = keyFigure(paper.slug)!, card = paperCardBars(paper.slug)!;
      expect(card.bars.length, paper.slug).toBe(Math.min(4, full.rows.length));
      expect(new Set(card.bars.map(bar => bar.label)).size, paper.slug).toBe(card.bars.length);
      expect(card.of, paper.slug).toBe(full.rows.length > 4 ? full.rows.length : undefined);
      for (const bar of card.bars) {
        expect(full.rows.some(row => row.label === bar.label), `${paper.slug}: ${bar.label}`).toBe(true);
        expect(bar.left >= 0 && bar.width >= 0 && bar.left + bar.width <= 100.1, `${paper.slug}: ${bar.label}`).toBe(true);
      }
    }
    const labels = (slug: string) => paperCardBars(slug)!.bars.map(bar => bar.label);
    // the rows chosen by hand still show what the title says
    expect(labels("count-state-and-next-pitch-mlb")).toContain("Three balls");
    expect(labels("calibration-over-time-and-market-type").filter(label => label.startsWith("International soccer"))).toHaveLength(2);
    expect(labels("pitch-velocity-shape-by-type")).toEqual(expect.arrayContaining(["Four-Seam Fastball", "Changeup", "Curveball"]));
    const market = keyFigure("closing-reference-movement-measured")!.rows, drawn = labels("closing-reference-movement-measured");
    for (const end of [Math.min, Math.max]) expect(drawn).toContain(market.find(row => row.value === end(...market.map(r => r.value)))!.label);
    const signed = paperCardBars("halftime-margins-and-the-second-half-nba")!;
    expect(signed.zero).toBe(50);
    expect(signed.bars.map(bar => bar.left)).toEqual([50, 0]);
    expect(paperCardBars("nba-rest-asymmetry")).toMatchObject({ of: 5, interval: true });
  });

  it("counts a data file once when a paper cites it twice", () => {
    const paper = loadPapers().find(entry => entry.slug === "brier-decomposition-reliability-resolution")!;
    render(<PapersIndexPage />);
    const files = new Set(paper.evidence.map(entry => entry.artifact)).size;
    expect(files).toBeLessThan(paper.evidence.length);
    expect(screen.getByRole("heading", { name: paper.title }).closest("a")!.textContent).toContain(`${files} artifacts`);
  });

  it("narrows the list with a keyword select and restores it", () => {
    const papers = loadPapers();
    render(<PapersIndex papers={papers} />);
    const keyword = papers.flatMap(paper => paper.keywords).find((item, index, all) => all.indexOf(item) !== index)!;
    const expected = papers.filter(paper => paper.keywords.includes(keyword)).length;
    fireEvent.change(screen.getByLabelText("Keyword"), { target: { value: keyword } });
    expect(screen.getByRole("status")).toHaveTextContent(`${expected} of ${papers.length}`);
    fireEvent.change(screen.getByLabelText("Keyword"), { target: { value: "any" } });
    expect(screen.getByRole("status")).toHaveTextContent(`${papers.length} of ${papers.length}`);
  });

  it("shows an empty state when nothing is published", () => {
    render(<PapersIndex papers={[]} />);
    expect(screen.getByText(/No papers are published yet/)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("provides three resolvable start-here readings without a keyword wall", () => {
    const papers = loadPapers();
    const { container } = render(<PapersIndex papers={papers} />);
    const startHere = screen.getByRole("region", { name: "A short route through the research record" });
    const links = within(startHere).getAllByRole("link");
    expect(links).toHaveLength(3);
    links.forEach(link => expect(link).toHaveAttribute("href", expect.stringMatching(/\/analytics\/papers\/[a-z0-9-]+\/?$/)));
    // one button per sport, "All sports", and "Covers soccer" (cross-sport papers that read soccer data)
    expect(container.querySelectorAll(".paper-chips button").length).toBeLessThanOrEqual(paperSports(papers).length + 2);
  });
});
