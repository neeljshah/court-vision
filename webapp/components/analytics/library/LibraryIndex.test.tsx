import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { getLibraryEntries } from "@/lib/analytics/libraryData";
import BrowsePage from "@/app/(analytics)/analytics/browse/page";

it("lists every library entry once, whatever page the explorer is on", () => {
  render(<BrowsePage />);
  const list = screen.getByRole("heading", { name: "Every entry on one list" }).closest("section")!;
  const entries = getLibraryEntries();
  expect(list.querySelectorAll("li")).toHaveLength(entries.length);
  expect(new Set([...list.querySelectorAll("a")].map((a) => a.getAttribute("href")!.replace(/\/$/, "")))).toEqual(new Set(entries.map(({ href }) => href.replace(/\/$/, ""))));
  for (const { href } of within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole<HTMLAnchorElement>("link")) expect(document.getElementById(href.split("#")[1])).not.toBeNull();
  expect(list).toHaveTextContent(/snapshot generated \d{4}-/);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});
