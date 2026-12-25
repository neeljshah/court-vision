import { describe, expect, it } from "vitest";
import { loadCountContext } from "./countContext.server";
import { countMix, orderMix } from "./countMix";

const data = loadCountContext();
const [behind, even, ahead] = data.classes;

describe("count mix comparison", () => {
  it("aligns pitch codes across ranks and compares unrounded classified shares", () => {
    const { rows, groups } = countMix(data)!;
    expect(groups.map(row => row.id)).toEqual(["behind", "even", "ahead"]);
    expect(rows).toHaveLength(10);
    const first = orderMix(rows, "gap")[0];
    expect(first.id).toBe("SI");
    expect(first.values.behind).toBe(34992 / 181462);
    expect(first.values.ahead).toBe(21700 / 204107);
    expect(first.values.gap).toBe(21700 / 204107 - 34992 / 181462);
    expect(first.sourcePaths).toContain("by_leverage_class[2].pitch_mix_top[3]");
    expect(orderMix(rows, "ahead")[0].id).toBe("FF");
    for (const group of groups) {
      const total = rows.reduce((sum, row) => sum + row.values[group.id + "_n"]!, 0);
      expect(total + group.remainderN! + group.missingN!).toBe(group.n);
    }
  });

  it("does not pool duplicate, absent or overlapping groups", () => {
    for (const classes of [[even, behind], [behind, ahead, ahead, even], [behind, { ...even, overlapping: true }, ahead]]) {
      expect(countMix({ ...data, classes })).toBeNull();
    }
  });

  it("keeps an omitted cell blank without discarding a published zero or either other group", () => {
    const partial = { ...ahead, pitchMix: ahead.pitchMix.filter(item => item.pitchType !== "SI") };
    const empty = { ...even, pitchMix: [{ pitchType: "SI", n: 0, pct: 0 }] };
    const { rows } = countMix({ ...data, classes: [partial, empty, behind] })!;
    const si = rows.find(row => row.id === "SI")!;
    expect(si.values).toMatchObject({ behind_n: 34992, even: 0, even_n: 0, ahead_n: null, ahead: null, gap: null });
    expect(orderMix(rows, "gap").at(-1)?.id).toBe("SI");
    expect(rows.find(row => row.id === "FF")!.values.gap).toBeCloseTo(-0.0545, 4);
  });

  it("rejects an impossible total even when each classified count and percentage agrees", () => {
    const inconsistent = {
      ...behind, n: 10, pitchTypeN: 10, missingN: 0, remainderN: null, remainderPct: null,
      pitchMix: ["SI", "FF"].map(pitchType => ({ pitchType, n: 6, pct: 60 })),
    };
    const mix = countMix({ ...data, classes: [inconsistent, even, ahead] })!;
    for (const code of ["SI", "FF"]) {
      const row = mix.rows.find(row => row.id === code)!;
      expect(row.values).toMatchObject({ behind_n: null, behind: null, gap: null });
      expect(row.values.ahead).toBeGreaterThan(0);
    }
  });

  it("does not calculate from an inconsistent count, duplicate pitch or unusable denominator", () => {
    const item = ahead.pitchMix[0];
    for (const patch of [
      { pitchTypeN: 0 }, { pitchTypeN: null }, { pitchMix: [item, item] },
      { pitchMix: [{ ...item, pct: 0 }] }, { pitchMix: [{ ...item, n: null }] },
    ]) {
      const mix = countMix({ ...data, classes: [behind, even, { ...ahead, ...patch }] })!;
      expect(mix.rows.find(row => row.id === "FF")!.values).toMatchObject({ ahead: null, gap: null });
    }
  });
});
