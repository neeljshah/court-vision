// @vitest-environment jsdom
import { render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import EntitiesIndexPage from "./page";

// Next only prefetches in production. Expose the Link policy in the test DOM.
vi.mock("next/link", () => ({
  default: ({ prefetch, ...props }: ComponentProps<"a"> & { prefetch?: boolean | null }) =>
    <a {...props} data-prefetch={String(prefetch)} />,
}));

it("keeps directory profiles navigable without prefetching every visible destination", () => {
  const { container } = render(<EntitiesIndexPage />);
  const links = [...container.querySelectorAll<HTMLAnchorElement>("a.pl-card, tr[data-name] a")];

  expect(links.some(link => link.matches(".pl-card"))).toBe(true);
  for (const pack of ["nba_players", "mlb_pitch", "calibration"]) {
    expect(links.some(link => link.closest(`[data-pack="${pack}"]`))).toBe(true);
  }
  const unexpected = links.filter(link =>
    !link.pathname.startsWith("/analytics/players/") || link.dataset.prefetch !== "false"
  );
  expect(unexpected.map(link => link.pathname)).toEqual([]);
});
