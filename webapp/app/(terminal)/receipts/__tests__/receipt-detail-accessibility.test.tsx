import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import ReceiptDrillPage from "../[row]/page";

afterEach(cleanup);

function renderReceipt(row: string) {
  return render(<main id="main-content"><ReceiptDrillPage params={{ row }} /></main>);
}

describe("receipt detail accessibility", () => {
  it.each(["8", "11", "15", "17", "missing"])("keeps the shell's sole main landmark for row %s", (row) => {
    renderReceipt(row);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("link", { name: /receipts/ })).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it.each(["8", "15"])("makes the model confidence-interval table keyboard reachable for row %s", (row) => {
    renderReceipt(row);
    const region = screen.getByRole("region", { name: "Model calibration confidence intervals" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table")).toBeVisible();
    region.focus();
    expect(region).toHaveFocus();
  });

  it("does not call a bin under the 5-game floor within noise", () => {
    renderReceipt("15");
    const region = screen.getByRole("region", { name: "Model calibration confidence intervals" });
    const bin = within(region).getByText("[0.112, 0.163]").closest("tr")!;
    expect(bin).toHaveTextContent("not counted -- fewer than 5 games");
    expect(bin).not.toHaveTextContent("within noise");
  });
});
