// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PercentileBar } from "./PercentileBar";

it("uses the field-specific ranked cohort in its caption", () => {
  render(<PercentileBar pct={31} nRanked={184} />);
  const caption = "Percentile rank 31 among 184 measured profiles";

  expect(screen.getByText(caption)).toBeInTheDocument();
  expect(screen.getByRole("img", { name: caption })).toContainElement(screen.getByText(caption));
  expect(screen.queryByRole("img", { name: /31th/ })).not.toBeInTheDocument();
});

it("reports a published tied percentile without a higher-than claim", () => {
  render(<PercentileBar pct={50} nRanked={44} />);
  expect(screen.getByText("Percentile rank 50 among 44 measured profiles")).toBeInTheDocument();
  expect(screen.queryByText(/Higher than/)).not.toBeInTheDocument();
});

it("groups the caption and fill in one named graphic for zero and fractional ranks", () => {
  const { rerender } = render(<PercentileBar pct={0} nRanked={482} published />);
  const zero = "Percentile rank 0 among 482 published profiles";
  expect(screen.getByRole("img", { name: zero })).toHaveTextContent(zero);
  rerender(<PercentileBar pct={84.210526} nRanked={19} />);
  const caption = "Percentile rank 84 among 19 measured profiles";
  const graphic = screen.getByRole("img", { name: caption });
  expect(graphic).toHaveTextContent(caption);
  expect(graphic.querySelector('[style*="width"]')).toHaveStyle({ width: "84.210526%" });
});

it("omits the cohort when ranked support is unknown", () => {
  render(<PercentileBar pct={82} />);
  expect(screen.getByText("Percentile rank 82")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Percentile rank 82" })).toBeInTheDocument();
  expect(screen.queryByText(/measured profiles/)).not.toBeInTheDocument();
});

it("prints both ends of the scale beside the bar", () => {
  render(<PercentileBar pct={31} nRanked={184} />);
  expect(screen.getByText("0", { exact: true })).toHaveAttribute("aria-hidden", "true");
  expect(screen.getByText("100", { exact: true })).toHaveAttribute("aria-hidden", "true");
});
