// The opening of every claim page: a brief for each published claim, each number read from a
// file in this tree, and a printed command whose expected output is that file's own fields.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import index from "@/public/data/showcase/evidence_index.json";
import { ADDRESSED_TO_HIRERS, restOfDocument } from "@/components/evidence/claimDocument.server";
import { CLAIM_BRIEF_SLUGS, claimBrief } from "../claimBrief.server";
import { RETRACTED_TOKENS } from "../packetVerdicts";

const ROOT = join(process.cwd(), "..");

describe("claim briefs", () => {
  it("covers every published claim, in plain words, and names a file that exists", () => {
    expect([...CLAIM_BRIEF_SLUGS].sort()).toEqual(index.claims.map((c) => c.slug).sort());
    for (const slug of CLAIM_BRIEF_SLUGS) {
      const b = claimBrief(slug)!;
      expect(b.says, slug).toMatch(/^[^.]+\.$/); // one sentence
      expect(existsSync(join(ROOT, b.file)), b.file).toBe(true);
      expect(Boolean(b.number) !== Boolean(b.noNumber), slug).toBe(true);
      if (b.number) for (const v of Object.values(b.number)) expect(v, slug).not.toMatch(/undefined|NaN|null/);
      if (b.commands) expect(b.expect, slug).toBeTruthy();
      const text = JSON.stringify(b);
      expect(text).not.toMatch(/\b(perfect|validated|proven|state of the art|production ready)\b/i);
      for (const t of RETRACTED_TOKENS) expect(text).not.toContain(t);
    }
    expect(claimBrief("nope")).toBeNull();
    expect(claimBrief("constructor")).toBeNull();
  });

  it("prints the fields the number is made of", () => {
    const d = JSON.parse(readFileSync(join(ROOT, "scripts/platformkit/analytics_showcase/out/murphy_decomposition.json"), "utf-8"));
    const b = claimBrief("calibration-decomposition")!;
    expect(b.expect).toBe([d.sports.mlb.model_prob.brier, d.sports.mlb.market_prob.brier, d.sports.mlb.n_rows].join(" "));
    expect(b.commands).toContain("d['sports']['mlb']['model_prob']['brier']");
    expect(b.commands).toContain("murphy_decomposition.py --check");
  });

  it("returns the document's remaining sections and holds back withdrawn figures and hirer text", () => {
    expect(restOfDocument("player-props").sections.map((s) => s.md).join("\n")).toMatch(/^\| Stat \|/m);
    for (const slug of CLAIM_BRIEF_SLUGS) {
      for (const s of restOfDocument(slug).sections) {
        expect(ADDRESSED_TO_HIRERS.test(s.md), `${slug}: ${s.heading}`).toBe(false);
        for (const t of RETRACTED_TOKENS) expect(s.md, slug).not.toContain(t);
        expect(s.md).not.toMatch(/!\[/);
      }
    }
    expect(restOfDocument("../x")).toEqual({ sections: [], kept: [] });
  });
});
