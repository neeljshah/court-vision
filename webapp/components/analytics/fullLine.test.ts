import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { fullLine } from "./fullLine.server";

const modules = (JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/site_manifest.json"), "utf8")) as { modules: { id: string; one_line: string }[] }).modules;

it("replaces every manifest line that was cut with the module's own full sentence", () => {
  const cut = modules.filter((m) => m.one_line.trimEnd().endsWith("..."));
  expect(cut.length).toBeGreaterThan(0);
  for (const m of cut) {
    const line = fullLine(m.id, m.one_line);
    expect(line, m.id).not.toMatch(/\.\.\.$/);
    expect(line.startsWith(m.one_line.trimEnd().slice(0, -3).trimEnd()), m.id).toBe(true);
  }
});

it("leaves a line alone when it is whole, or when no longer text is published", () => {
  expect(fullLine("murphy_decomposition", "A whole line.")).toBe("A whole line.");
  expect(fullLine("murphy_decomposition", "No file says this...")).toBe("No file says this...");
  expect(fullLine("no-such-module", "Cut...")).toBe("Cut...");
});
