// Every claim page: the plain sentence, the number box and the check box come before the
// document's own prose, and tables and code blocks of the document render as such.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";
import { claimBrief } from "@/lib/claimBrief.server";
import { listClaimSlugs } from "@/lib/evidence.server";
import EvidenceClaimPage, { generateMetadata } from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
afterEach(cleanup);

it("opens every claim with its sentence, number, file and check", () => {
  for (const claim of listClaimSlugs()) {
    const b = claimBrief(claim)!;
    const { container, getByTestId, unmount } = render(<EvidenceClaimPage params={{ claim }} />);
    expect(container.querySelectorAll("h1"), claim).toHaveLength(1);
    expect(container.querySelector("h1")!.textContent).toBe(b.title);
    expect(container.querySelector('header [data-role="says"]')!.textContent).toBe(b.says);
    const box = getByTestId("claim-brief");
    expect(box.textContent).toContain(b.number ? b.number.sample : b.noNumber!);
    expect(within(box).getByRole("link").getAttribute("href")).toContain("github.com/neeljshah/court-vision/blob/master/");
    expect(getByTestId("check-yourself").textContent).toContain(b.commands ?? "read access");
    expect(container.textContent, claim).not.toMatch(/hire signal|\*Figure:|```|\|---/);
    expect(generateMetadata({ params: { claim } }).description).toContain(b.says.slice(0, 40));
    unmount();
  }
});

it("renders the document's tables and code blocks", () => {
  const props = render(<EvidenceClaimPage params={{ claim: "player-props" }} />);
  expect(props.container.querySelector("details table th")!.textContent).toBe("Stat");
  props.unmount();
  const sim = render(<EvidenceClaimPage params={{ claim: "possession-simulator" }} />);
  expect(sim.container.querySelector("details pre code")!.textContent).toContain("one possession");
  const privateRow = (path: string) => [...sim.container.querySelectorAll("tbody tr")].find((r) => r.textContent!.includes(path))!.textContent;
  expect(privateRow("src/sim/basketball_sim.py")).toContain("(private repository)");
  expect(privateRow("docs/architecture/possession-simulator.md")).not.toContain("(private repository)"); // a public file, linked
});
