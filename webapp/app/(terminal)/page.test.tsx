// Home: every date-bearing line says it is the end of a frozen export, from the data files.
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import desk from "@/public/data/desk/latest.json";
import manifest from "@/public/demo-data/manifest.json";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe("home page dates", () => {
  it("names the frozen export and its last published night", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "snapshot");
    vi.resetModules();
    const { default: Home } = await import("./page");
    const { plainDay } = await import("@/components/shell/snapshot.server");
    render(<Home />);
    const note = screen.getByTestId("frozen-export").textContent ?? "";
    expect(note).toContain(`the paper record ends on ${plainDay(desk.date)}`);
    expect(note).toContain(`the game board was captured on ${plainDay(manifest.generated_at)}`);
    const status = screen.getByTestId("forward-status").textContent ?? "";
    expect(status).toContain(`last published night ${plainDay(desk.health.nights[desk.health.nights.length - 1].date)}:`);
    expect(status).not.toMatch(/latest published/);
    expect(screen.getByTestId("home-h2").textContent).toMatch(/MLB moneyline/);
  });
});
