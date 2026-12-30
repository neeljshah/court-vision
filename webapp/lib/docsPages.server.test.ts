import { describe, expect, it } from "vitest";
import {
  HELD_BACK, loadChangelog, loadFaq, parseBlocks, parseChangelog, parseFaq, readDoc, resolveDocHref, splitReleases,
} from "./docsPages.server";

describe("document links", () => {
  it("resolves against the document's own folder, and keeps absolute links", () => {
    const gh = "https://github.com/neeljshah/court-vision";
    expect(resolveDocHref("../README.md#verify-it-yourself", "docs/FAQ.md")).toBe(`${gh}/blob/master/README.md#verify-it-yourself`);
    expect(resolveDocHref("JOB_EVIDENCE_PACKET.md", "docs/FAQ.md")).toBe(`${gh}/blob/master/docs/JOB_EVIDENCE_PACKET.md`);
    expect(resolveDocHref("webapp/", "README.md")).toBe(`${gh}/tree/master/webapp/`);
    expect(resolveDocHref("docs/FAQ.md", "CHANGELOG.md", "/court-vision")).toBe("/court-vision/faq/");
    expect(resolveDocHref("https://example.org/x", "docs/FAQ.md")).toBe("https://example.org/x");
    expect(resolveDocHref("#a", "docs/FAQ.md")).toBe("#a");
  });
});

describe("parseBlocks", () => {
  it("reads wrapped paragraphs, nested lists, fences, quotes and tables", () => {
    const b = parseBlocks("one\ntwo\n\n- a\n  more\n  - deep\n- b\n\n```bash\nrun\n\nit\n```\n> q1\n> q2\n\n| h | i |\n|---|---|\n| 1 | 2 |\n\n1. x\n");
    expect(b).toEqual([
      { kind: "p", text: "one two" },
      { kind: "list", ordered: false, items: [{ text: "a more", children: [{ text: "deep", children: [] }] }, { text: "b", children: [] }] },
      { kind: "code", text: "run\n\nit" },
      { kind: "quote", text: "q1 q2" },
      { kind: "table", head: ["h", "i"], rows: [["1", "2"]] },
      { kind: "list", ordered: true, items: [{ text: "x", children: [] }] },
    ]);
  });
});

describe("the two documents", () => {
  it("shows every question of docs/FAQ.md, numbered in order, each with an answer", () => {
    const qs = loadFaq().groups.flatMap((g) => g.questions);
    expect(qs.length).toBe((readDoc("docs/FAQ.md").match(/^### /gm) ?? []).length);
    expect(qs.map((q) => q.n)).toEqual(qs.map((_, i) => i + 1));
    for (const q of qs) expect(q.blocks.length, q.question).toBeGreaterThan(0);
    expect(() => parseFaq("# T\n\nlead\n")).toThrow(/docs\/FAQ.md/);
  });

  it("shows every release of CHANGELOG.md under its own id, and loses no entry silently", () => {
    const md = readDoc("CHANGELOG.md");
    const { releases } = loadChangelog();
    expect(releases.length).toBe((md.match(/^## /gm) ?? []).length);
    expect(new Set(releases.map((r) => r.id)).size).toBe(releases.length);
    expect(releases.reduce((a, r) => a + r.entries, 0)).toBe((md.match(/^- /gm) ?? []).length);
    const [open, older] = splitReleases(releases);
    expect(open.at(-1)?.version).toBe("0.19.0");
    expect(open.length + older.length).toBe(releases.length);
  });

  it("holds back and counts a line with a withdrawn figure", () => {
    const r = parseChangelog("# C\n\n## [1.0.0] - 2026-01-01 -- T\n\n### Added\n- fine\n- hit 78.11% then\n\n### Measured (RETRACTED)\n- was read as good\n\n[1.0.0]: https://x.test/1\n").releases[0];
    expect(r).toMatchObject({ entries: 3, held: 2, url: "https://x.test/1", date: "2026-01-01", title: "T" });
    expect(JSON.stringify(r)).not.toMatch(/78\.11|read as good/);
    const kept = JSON.stringify(loadChangelog().releases.map((x) => [x.lead, x.sections.map((s) => s.blocks)]));
    expect(HELD_BACK.exec(kept)?.[0] ?? null).toBeNull();
    expect(() => parseChangelog("# C\n")).toThrow(/CHANGELOG.md/);
  });
});
