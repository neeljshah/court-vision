import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The two count files are absent; every other file reads as published.
vi.mock("node:fs", async (original) => {
  const fs = await original<typeof import("node:fs")>();
  const readFileSync = ((path: string, ...rest: unknown[]) => {
    if (/mechanism_ledger_export|reject_graveyard/.test(String(path))) throw new Error("ENOENT");
    return (fs.readFileSync as (...a: unknown[]) => unknown)(path, ...rest);
  }) as typeof fs.readFileSync;
  return { ...fs, readFileSync, default: { ...fs, readFileSync } };
});

import TheLoopPage from "./page";

describe("TheLoopPage without its count files", () => {
  it("says not available instead of a figure", () => {
    const { container } = render(<TheLoopPage />);
    expect(container).toHaveTextContent("Recorded runs: not available. Confirmed: not available. Null: not available. Not testable: not available.");
    expect(within(screen.getByRole("region", { name: "The graveyard" })).getAllByText("not available")).toHaveLength(3);
  });
});
