import { describe, expect, it } from "vitest";
import scoreboard from "@/public/data/showcase/fwd_claim_scoreboard.json";
import { buildClaimHistory, claimFamilyId, claimFamilyLabel, flipDestinations } from "./claimHistory";

describe("claim history", () => {
  const ledger = buildClaimHistory(scoreboard);

  it("keeps the published family and rerun census", () => {
    expect(ledger.families).toHaveLength(259);
    expect(ledger.runCount).toBe(287);
    expect(ledger.undatedRunCount).toBe(142);
  });

  it("names claims in plain words, one name per claim within a sport", () => {
    expect(claimFamilyLabel({ hypothesis: "boxdetail_largest_lead_persistence_q8_orig_2026_slice" })).toBe("box score: largest lead persistence q8 original 2026 slice");
    expect(claimFamilyLabel({ hypothesis: "tto_x_platoon_interaction__h1" })).toBe("times through the order by platoon interaction (first half of the sample)");
    expect(claimFamilyLabel({ hypothesis: "three_in_four_fatigue" })).toBe("three in four fatigue");
    expect(new Set(ledger.families.map(family => `${family.sport} ${claimFamilyLabel(family)}`)).size).toBe(ledger.families.length);
    for (const family of ledger.families) expect(claimFamilyLabel(family)).not.toContain("_");
  });

  it("preserves source order for undated reruns", () => {
    const family = ledger.families.find(item => item.hypothesis === "three_in_four_fatigue");
    expect(family?.history.map(run => run.runTs)).toEqual([null, null]);
    expect(family?.history.map(run => run.verdict)).toEqual(["NULL_LOCAL", "CONFIRMED_LOCAL"]);
  });

  it("resolves all five published flip destinations to ledger families", () => {
    const destinations = flipDestinations(ledger);
    expect(destinations).toHaveLength(5);
    expect(destinations.every(family => ledger.families.some(item => claimFamilyId(item) === claimFamilyId(family)))).toBe(true);
  });
});
