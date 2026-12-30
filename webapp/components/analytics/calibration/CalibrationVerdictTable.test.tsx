// The notes read their figures from public files; the published values must not move with that.
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { canonicalFigures } from "@/lib/canonicalFigures.server";
import { CalibrationVerdictTable } from "./CalibrationVerdictTable";

it("prints the published in-play ticks, draw baseline and after-repair figures", () => {
  const { container } = render(<CalibrationVerdictTable figures={canonicalFigures()} />);
  expect(container.querySelector('[data-key="mlb_ingame_vs_kalshi_mid"]')).toHaveTextContent("78,986 ticks");
  const soccer = container.querySelector('[data-key="soccer_ingame_vs_kalshi_mid"]');
  expect(soccer).toHaveTextContent("9,003 ticks");
  expect(soccer).toHaveTextContent("0.1846 (constant 50%, before repair");
  expect(container.querySelector("#soccer-join-note")).toHaveTextContent("On the 27 games kept by the repair, the Brier scores are 0.3325 for the model and 0.1952 for the market");
  expect(container.querySelector("#ingame-join-caveat")).toHaveTextContent("The other in-play sections use the 178-game revision (0.1668 and 0.1510)");
});
