import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TERMS, termsIn } from "./terms";
import { WordsUsed } from "./WordsUsed";

const glossary = readFileSync(join(process.cwd(), "../docs/GLOSSARY.md"), "utf8").replace(/\r\n/g, "\n").replace(/\n[ \t]+/g, " ").replaceAll("**", "");

it("copies ten definitions from docs/GLOSSARY.md", () => {
  expect(TERMS).toHaveLength(10);
  for (const { term, text } of TERMS) {
    expect(glossary).toContain(`- ${term} -- ${text}`);
    expect(text).not.toMatch(/\b(ROI|profit|bankroll|edge)\b/i);
  }
});

it("lists only the terms the page uses, and nothing when it uses none", () => {
  expect(termsIn("The Brier score, held out by season").map((t) => t.term)).toEqual(["Brier score", "OOS (out-of-sample)"]);
  const { container, rerender } = render(<WordsUsed text="expected calibration error" />);
  expect(screen.getByText("Words used on this page (2)")).toBeInTheDocument();
  rerender(<WordsUsed text="nothing here" />);
  expect(container).toBeEmptyDOMElement();
});
