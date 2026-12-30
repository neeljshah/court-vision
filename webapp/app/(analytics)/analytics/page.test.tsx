// The index must list every fixed analytics page: a new folder with a page.tsx here fails this test
// until it is added to GROUPS (page.tsx) or becomes a redirect stub (lib/redirects.ts).
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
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
    const listed = screen.getAllByRole("link").map((a) => a.getAttribute("href")!.replace(/\/+$/, ""));
    expect(fixed.filter((h) => !listed.includes(h))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
  });
});
