import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadClaimHistory } from "@/lib/analytics/claimHistory.server";
import { loadLoopCounts, parseCatalog } from "@/lib/analytics/researchLoopCounts.server";
import { LoopCountCharts, RejectionCharts } from "./LoopCounts";

const gate = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/reject_graveyard.json"), "utf8"));
const board = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/fwd_claim_scoreboard.json"), "utf8"));
const ledger = loadClaimHistory(), counts = loadLoopCounts(ledger);
const artifactOnly = ledger.families.filter(family => family.currentStatus === "verified" && family.history[family.history.length - 1]?.verdict === "ARTIFACT_CONFIRMED");

describe("research loop counts", () => {
  it("adds every bar up to its own published total", () => {
    expect(counts.rows.map(row => row.id)).toEqual(["classes", "families", "gate"]);
    [...counts.rows, ...counts.bySport].forEach(row => expect(row.parts.reduce((sum, part) => sum + part.count, 0), row.label).toBe(row.total));
    expect(counts.rows[1].total).toBe(board.summary.n_families);
    expect(counts.bySport.reduce((sum, row) => sum + row.total, 0)).toBe(board.summary.n_families);
    expect(counts.rows[2].total).toBe(gate.full_history_row_count);
    expect(counts.stages.reduce((sum, stage) => sum + stage.count, 0)).toBe(gate.reject_row_count);
  });

  it("reads tested and shipped from the catalog report and never turns a missing file into zero", () => {
    expect(counts.catalog).toEqual({ tested: 60, shipped: 0 });
    expect(parseCatalog(null)).toBeNull();
    expect(parseCatalog("catalog_signals_on_disk=60\n")).toBeNull();
  });

  it("shows the counts in words beside the bars", () => {
    render(<><LoopCountCharts counts={counts} artifactOnly={artifactOnly} /><RejectionCharts counts={counts} /></>);
    expect(screen.getByRole("heading", { name: "60 signal classes tested, 0 shipped" })).toBeVisible();
    expect(screen.getByText(/not a shipped signal/)).toBeVisible();
    expect(artifactOnly).toHaveLength(1);
    expect(screen.getByText(/The held count includes 1 that is not a finding/)).toBeVisible();
    expect(screen.getByText(/The held count for MLB includes the one that is not a finding/)).toBeVisible();
    expect(screen.getByRole("img", { name: /Cumulative reject and defer rows/ })).toBeInTheDocument();
  });
});
