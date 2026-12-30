import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CheckpointCurves } from "./CheckpointCurves";

it("counts the checkpoints in its title and draws three lines per sport", () => {
  const rows = [{ label: "1", n: 10, market: 0.2, model: 0.25, naive: 0.22 }, { label: "2", n: 5, market: 0.2, model: 0.1, naive: 0.2 }];
  const { container } = render(<CheckpointCurves panels={[{ name: "MLB", unit: "Inning", rows }]} />);
  expect(screen.getByRole("heading")).toHaveTextContent("The market scores better than the model at 1 of 2 checkpoints");
  expect(container.querySelectorAll("path")).toHaveLength(3);
  expect(container).toHaveTextContent("15 rows. Fewest at one checkpoint: 5.");
  expect(container.innerHTML).not.toMatch(/NaN/);
});
