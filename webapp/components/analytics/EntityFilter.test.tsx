// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EntityFilter } from "./EntityFilter";

const path = "/analytics/players/?from=library#batters";
const profile = "/analytics/players/mlb_batters/andy_ib_ez/";
const routerState = { router: { token: "preserve" } };

function directory() {
  return render(<div onClick={event => event.preventDefault()}>
    <EntityFilter packs={[{ id: "batters", label: "Batters", count: 2 }]} />
    <section className="pl-fsec">
      <a className="pl-card" data-name="andy ib&aacute;&ntilde;ez" href={profile}><span>Analysis</span></a>
    </section>
    <section id="batters" className="pl-fsec" data-pack="batters">
      <table><tbody>
        <tr data-name="andy ib&aacute;&ntilde;ez"><td><a href={profile}>Andy</a></td></tr>
        <tr data-name="other"><td><a href="/other">Other</a></td></tr>
      </tbody></table>
    </section>
    <a href="/about">About</a>
  </div>);
}

beforeEach(() => {
  window.history.replaceState(routerState, "", path);
  vi.spyOn(HTMLAnchorElement.prototype, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
  vi.spyOn(HTMLAnchorElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 120, 60, 30));
});

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it.each(["Analysis", "Andy"])("returns to the selected %s link with the right filter, counts and focus", async name => {
  const first = directory();
  const length = window.history.length;
  fireEvent.input(screen.getByRole("searchbox"), { target: { value: " IBANEZ " } });
  fireEvent.click(screen.getByText(name));
  expect(window.history.length).toBe(length);
  expect(window.location.pathname + window.location.search + window.location.hash).toBe(path);
  expect(window.history.state).toMatchObject(routerState);
  first.unmount();
  const restored = directory();
  expect(screen.getByRole("searchbox")).toHaveValue(" IBANEZ ");
  expect(screen.getByRole("status")).toHaveTextContent("1 matching table row and 1 analysis card");
  expect(screen.getByText("Other")).not.toBeVisible();
  expect(screen.getByRole("link", { name: "Batters 1" })).toHaveAttribute("href", "#batters");
  await waitFor(() => expect(screen.getByText(name).closest("a")).toHaveFocus());
  fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
  expect(screen.getByRole("searchbox")).toHaveFocus();
  expect(window.history.state).toEqual(routerState);
  restored.unmount();
  directory();
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getByText("Other")).toBeVisible();
});

it("leaves unrelated links, new tabs and fresh visits alone", () => {
  const old = directory();
  fireEvent.input(screen.getByRole("searchbox"), { target: { value: "Andy" } });
  fireEvent.click(screen.getByText("About"));
  fireEvent.click(screen.getByText("Andy"), { ctrlKey: true });
  fireEvent.click(screen.getByText("Analysis"), { metaKey: true });
  expect(window.history.state).toEqual(routerState);
  fireEvent.click(screen.getByText("Andy"));
  old.unmount();
  window.history.replaceState(null, "", "/analytics/players/");
  directory();
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getByText("Other")).toBeVisible();
});

it("ignores a stale profile destination and keeps the full directory available", () => {
  window.history.replaceState({ cvDirectoryReturn: { query: "absent", href: "/removed/" } }, "");
  directory();
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getByRole("link", { name: "Batters 2" })).toBeVisible();
});
