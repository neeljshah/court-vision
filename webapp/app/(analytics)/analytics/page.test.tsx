// The index must list every fixed analytics page: a new folder with a page.tsx here fails this test
// until it is added to GROUPS (page.tsx) or becomes a redirect stub (lib/redirects.ts).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { resolveRedirect } from "@/lib/redirects";
import AnalyticsIndexPage from "./page";

const DIR = join(process.cwd(), "app", "(analytics)", "analytics");

describe("/analytics/ index", () => {
  it("links to every fixed analytics page, once", () => {
    const fixed = readdirSync(DIR).filter((d) => existsSync(join(DIR, d, "page.tsx")))
      .map((d) => `/analytics/${d}`).filter((h) => resolveRedirect(h) === null);
    expect(fixed).toContain("/analytics/calibration");
    render(<AnalyticsIndexPage />);
    // The results band above the sections links to some of the same pages, so only the sections are counted.
    const listed = within(screen.getByTestId("index-sections")).getAllByRole("link").map((a) => a.getAttribute("href")!.replace(/\/+$/, ""));
    expect(fixed.filter((h) => !listed.includes(h))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("counts what a page holds from its own files", () => {
    render(<AnalyticsIndexPage />);
    const files = (dir: string) => readdirSync(join(process.cwd(), "public", "data", dir));
    const cards = files("showcase").filter((f) => /^atlas_(?!calibration).*_manifest\.json$/.test(f))
      .reduce((sum, f) => sum + JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", f), "utf8")).n_entries, 0);
    expect(screen.getByText(`${files("papers").filter((f) => f.endsWith(".json")).length} papers`)).toBeInTheDocument();
    expect(screen.getByText(`${cards.toLocaleString("en-US")} player, team and pitch cards`)).toBeInTheDocument();
  });

  it("opens every contents link on a section that exists", () => {
    const { container } = render(<AnalyticsIndexPage />);
    const hrefs = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link").map((a) => a.getAttribute("href")!);
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) expect(container.querySelector(`[id="${h.slice(1)}"]`), h).not.toBeNull();
  });
});
