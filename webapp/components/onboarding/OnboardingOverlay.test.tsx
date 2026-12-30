import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const DESTINATIONS = [
  ["Home", "/"],
  ["Football tracking", "/soccer-tracking/"],
  ["Calibration", "/analytics/calibration"],
  ["Games", "/games"],
  ["Desk", "/desk"],
  ["Paper record", "/paper-trading"],
  ["Desk health", "/desk/health"],
  ["How it works", "/how-it-works"],
  ["Evidence", "/evidence"],
  ["Retraction record", "/evidence/retractions"],
] as const;

beforeEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.resetModules();
  // Next's CommonJS link helper caches the build-time basePath at load time.
  for (const id of ["next/link", "next/dist/client/link", "next/dist/client/add-base-path"]) {
    delete require.cache[require.resolve(id)];
  }
});

async function renderGuide(basePath: string) {
  vi.stubEnv("__NEXT_ROUTER_BASEPATH", basePath);
  // Reload the actual Next Link implementation after selecting this build mode.
  vi.doMock("next/link", () => ({
    default: require("next/dist/client/link").default,
  }));
  const { OnboardingOverlay } = await import("./OnboardingOverlay");
  render(<OnboardingOverlay />);
  // The guide never auto-opens (it would cover the landing page); open it from Help.
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /open the how-to-read-this guide/i }));
  const dialog = await screen.findByRole("dialog");
  return within(dialog).getAllByRole("link");
}

describe("OnboardingOverlay page guide", () => {
  it.each([
    ["snapshot", "/court-vision"],
    ["root", ""],
  ])("uses the correct %s deployment links", async (_mode, basePath) => {
    const links = await renderGuide(basePath);
    expect(links).toHaveLength(DESTINATIONS.length);
    DESTINATIONS.forEach(([label, destination], index) => {
      expect(links[index].textContent).toContain(label);
      // A static page outside the router: a plain <a>, prefixed by NEXT_PUBLIC_BASE_PATH (unset here).
      if (label === "Football tracking") return expect(links[index]).toHaveAttribute("href", destination);
      expect(links[index]).toHaveAttribute(
        "href",
        `${basePath}${destination}`.replace(/\/$/, "") || "/",
      );
    });
  });

  it("hands focus back to the Help button when Escape closes the guide", async () => {
    await renderGuide("/court-vision");
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // Queried after the close: Radix marks everything outside an open modal aria-hidden.
    const help = screen.getByRole("button", { name: /open the how-to-read-this guide/i });
    await waitFor(() => expect(document.activeElement).toBe(help));
  });

  it("closes on a guide link and reopens from the Help button", async () => {
    const links = await renderGuide("/court-vision");
    links[1].addEventListener("click", (event) => event.preventDefault(), { capture: true });
    fireEvent.click(links[1]);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /open the how-to-read-this guide/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});
