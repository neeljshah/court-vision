import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { buildPitchSequencing } from "@/lib/analytics/pitchSequencing";
import excess from "@/public/data/showcase/novel_pitch_repeat_excess.json";
import source from "@/public/data/showcase/pitch_sequencing.json";
import { repeatRows, RepeatPictures, type RepeatExcess } from "./RepeatPictures";

const data = buildPitchSequencing(source);

it("weighs the general share by every pair and never names the same pitch as a change", () => {
  const rows = repeatRows(data);
  expect(rows).toHaveLength(source.pitch_types.length);
  const all = source.by_class[0];
  const column = all.count_matrix.reduce((sum, row) => sum + row[0], 0), total = all.row_n_from.reduce((sum, n) => sum + n, 0);
  expect(rows[0].overall).toBeCloseTo(column / total, 9);
  expect(rows.every((row) => row.other.to !== row.type)).toBe(true);
});

it("prints the published excess with its interval and says what it cannot show", () => {
  render(<RepeatPictures data={data} excess={excess as unknown as RepeatExcess} />);
  const plot = screen.getByRole("figure", { name: /^Repeats were 3\.7 points above each pitcher's own mix, and most above it at 1-0/ });
  expect(plot).toHaveTextContent("+3.7 points (+3.5 points to +3.9 points)");
  expect(plot).toHaveTextContent("does not show a plan");
  expect(screen.getByRole("figure", { name: /for offspeed pitches \(\+5\.4 points\) and least for fastballs \(\+2\.\d points\)$/ })).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});
