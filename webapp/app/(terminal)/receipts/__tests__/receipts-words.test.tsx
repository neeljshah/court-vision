// receipts-words.test.tsx -- the first screen of /receipts/ says it is an archive and counts
// its verdicts in words; every verdict code in the file has plain words.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import receipts from "@/public/receipts.json";
import ReceiptsPage from "../page";
import ReceiptDrillPage from "../[row]/page";
import { checkpointWords, verdictCounts, verdictWords } from "../ledger";

describe("receipts in plain words", () => {
  it("counts every row once and has words for every code in the file", () => {
    expect(verdictCounts(receipts.rows).reduce((a, [, n]) => a + n, 0)).toBe(receipts.rows.length);
    for (const r of receipts.rows) expect(verdictWords(r.verdict, r.n)).not.toBe(r.verdict.replace(/_/g, " ").toLowerCase());
    render(<ReceiptsPage />);
    expect(screen.getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toMatch(/^An archive from July 2026/);
    expect(screen.getByTestId("receipt-counts").textContent).toContain(`${receipts.rows.length} rows in all.`);
  });

  it("prints every moment of the file in words, and an unknown one as it is", () => {
    for (const r of receipts.rows) expect(checkpointWords(r.checkpoint)).not.toMatch(/[|_]/);
    expect(checkpointWords("home_margin|end_inning_3")).toBe("home winning margin, end of inning 3");
    expect(checkpointWords("new_code")).toBe("new_code");
  });

  it("a row page has a readable heading and keeps the ledger key", () => {
    render(<ReceiptDrillPage params={{ row: "8" }} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).not.toMatch(/[|_]/);
    expect(screen.getByText(`ledger key: ${receipts.rows[8].sport_market} -- ${receipts.rows[8].checkpoint}`)).toBeInTheDocument();
  });
});
