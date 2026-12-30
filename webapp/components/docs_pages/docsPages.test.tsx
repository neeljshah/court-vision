import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ChangelogPage, { metadata as changelogMeta } from "@/app/(terminal)/changelog/page";
import FaqPage, { metadata as faqMeta } from "@/app/(terminal)/faq/page";
import VerifyPage, { metadata as verifyMeta } from "@/app/(terminal)/verify/page";
import { CommandText } from "@/components/showcase/CommandText";
import { loadChangelog, loadFaq, readDoc } from "@/lib/docsPages.server";
import { RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import { figure } from "@/lib/canonicalFigures.server";
import { byYear, knownFault, loadVerify, readmeRows, readmeShows, score } from "./verify.server";

const PAGES = [["faq", FaqPage, faqMeta], ["verify", VerifyPage, verifyMeta], ["changelog", ChangelogPage, changelogMeta]] as const;

describe.each(PAGES)("/%s/", (_name, Page, meta) => {
  it("has one h1, working in-page links, no unrendered markdown and no withdrawn figure", () => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const ids = [...container.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) expect(ids).toContain(a.getAttribute("href")!.slice(1));
    for (const a of container.querySelectorAll("a")) expect(a.getAttribute("href")).toMatch(/^(#|\/|https:|mailto:)/);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\]\(|\*\*|~~|undefined|NaN/);
    for (const t of RETRACTED_TOKENS) expect(text).not.toContain(t);
    expect(String(meta.description).length).toBeLessThan(160);
  });
});

describe("/changelog/", () => {
  it("says which notes are left out, counts the ones it holds back, and promises no complete list", () => {
    const { container } = render(<ChangelogPage />);
    const held = loadChangelog().releases.reduce((a, r) => a + r.held, 0);
    expect(screen.getByTestId("held-total").textContent).toMatch(new RegExp(`^${held} notes that mention returns or a withdrawn figure are left out`));
    expect(screen.getByTestId("held-total").textContent).toMatch(/opening note, .* is left\s+out too/);
    const blocks = screen.getAllByTestId("held").map((e) => Number.parseInt(e.textContent ?? "", 10));
    expect(blocks.reduce((a, n) => a + n, 0)).toBe(held);
    expect(`${container.textContent} ${changelogMeta.description}`).not.toMatch(/every release|newest first|_not yet/i);
  });
});

describe("/faq/", () => {
  it("prints every question once as a heading, with the results chart", () => {
    render(<FaqPage />);
    for (const q of loadFaq().groups.flatMap((g) => g.questions)) {
      expect(screen.getAllByRole("heading", { level: 3 }).filter((h) => h.textContent === `${q.n}${q.question}`)).toHaveLength(1);
    }
    expect(screen.getByText(/None of the 3 pregame models scored better/)).toBeTruthy();
  });
});

describe("/verify/", () => {
  const v = loadVerify();

  it("shows the lines the command prints, all equal, and its last line", () => {
    render(<VerifyPage />);
    expect(screen.getAllByTestId("check-row")).toHaveLength(v.rows.length);
    expect(v.rows.filter((r) => !r.equal)).toEqual([]);
    expect(v.others.length).toBeGreaterThan(0);
    expect(screen.getByText(`VERIFY: 1 recomputed and equal, ${v.others.length} not recomputable, 0 different`)).toBeTruthy();
    expect(v.fault).toMatch(/same day/);
  });

  it("splits the file into years that add up, and scores a small case by hand", () => {
    expect(v.years.reduce((a, y) => a + y.n, 0)).toBe(v.n);
    const rows = [{ date: "2024-01-01", model: 0.5, close: 0.8, y: 1 }, { date: "2025-01-01", model: 0.5, close: 0.4, y: 0 }];
    const s = score(rows);
    expect(s.model).toBeCloseTo(0.25, 12);
    expect(s.close).toBeCloseTo(0.1, 12);
    expect(s.gap).toBeCloseTo(0.15, 12);
    expect(byYear([...rows, ...rows]).map((y) => [y.label, y.n])).toEqual([["2024", 2], ["2025", 2]]);
  });

  it("reads the README row cell by cell: the model and the close swapped is a refusal", () => {
    const f = figure("soccer_ou25_pregame_vs_close")!;
    const stated = { n: f.n!, model: f.model!, close: f.close!, gap: f.gap!, ci95: f.ci95! };
    const row = readmeRows(readDoc("README.md")).find((r) => r[0].startsWith("Soccer over/under 2.5"))!;
    expect(readmeShows(row, stated)).toBe(true);
    const swapped = [...row];
    [swapped[2], swapped[3]] = [f.close!.toFixed(4), `close ${f.model!.toFixed(4)}`];
    expect(readmeShows(swapped, stated)).toBe(false);
    expect(readmeShows([row[0], row[1], row[3], row[2], ...row.slice(4)], stated)).toBe(false);
  });

  it("folds a long command without adding a character to it", () => {
    const text = "cd x\npython -m a.b.c --flag value";
    expect(render(<CommandText text={text} />).container.textContent).toBe(text);
  });

  it("falls back to the FAQ for the fault, and stops when neither file states it", () => {
    expect(knownFault("x", "One caution: a\nb\n\nz")).toBe("One caution: a b");
    expect(() => knownFault("x", "y")).toThrow(/known fault/);
    expect(readmeRows("a\n## Results\n\n| h |\n|---|\n| *x* | 1 |\n\n## Next\n| no |")).toEqual([["x", "1"]]);
  });
});
