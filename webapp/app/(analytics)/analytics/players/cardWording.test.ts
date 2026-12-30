// Card notes say what was measured. They must not read intent, role or cause into an outcome, and
// they must not print a data file's field names.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(process.cwd(), "public", "data", "insights", "entities");
const INFERRED = /pitched around|pitchers (attacked|challenged|refused|stayed|kept|used|worked)|challenged|avoided|shot diet|punished|elite|dominant|durab|tempo artifact|direct consequence|carries it|the reason/i;
const FIELD_NAME = /\b[a-z]+(_[a-z0-9]+)+\b/;

it("keeps every card note to what was measured", () => {
  let cards = 0;
  for (const pack of readdirSync(ROOT)) for (const file of readdirSync(join(ROOT, pack))) {
    const card = JSON.parse(readFileSync(join(ROOT, pack, file), "utf8")) as { one_liner: string; three_things: string[]; context_note: string };
    cards += 1;
    for (const line of [card.one_liner, ...card.three_things]) {
      expect(line, `${pack}/${file}`).not.toMatch(INFERRED);
      expect(line, `${pack}/${file}`).not.toMatch(FIELD_NAME);
      expect(line, `${pack}/${file}`).not.toMatch(/manifest/i);
    }
    expect(card.context_note.length, `${pack}/${file}`).toBeGreaterThan(40);
    expect(card.context_note, `${pack}/${file}`).not.toMatch(FIELD_NAME);
  }
  expect(cards).toBeGreaterThan(100);
});
