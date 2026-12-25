// Plain names for the Statcast pitch codes and count-class ids that the MLB pages show.
const PITCH_NAMES: Record<string, string> = {
  FF: "Four-Seam Fastball", SI: "Sinker", FC: "Cutter", SL: "Slider", ST: "Sweeper", SV: "Slurve",
  CU: "Curveball", KC: "Knuckle Curve", CH: "Changeup", FS: "Splitter",
};

export const pitchName = (code: string) => PITCH_NAMES[code] || code;

const COUNT_CLASSES: Record<string, { label: string; definition: string }> = {
  all: { label: "All counts", definition: "Every published transition, at any count." },
  behind: { label: "Pitcher behind", definition: "Balls outnumber strikes when the next pitch is thrown." },
  even: { label: "Even count", definition: "Balls and strikes are equal when the next pitch is thrown." },
  ahead: { label: "Pitcher ahead", definition: "Strikes outnumber balls when the next pitch is thrown." },
  two_strike: { label: "Two strikes", definition: "There are two strikes when the next pitch is thrown. This view overlaps the behind, even and ahead classes." },
  three_ball: { label: "Three balls", definition: "There are three balls when the next pitch is thrown. This view overlaps the behind, even and ahead classes." },
};

/** "Statcast pitch codes: Four-Seam Fastball (FF), Sinker (SI)." for the codes on the page; unknown codes are left out. */
export function pitchCodeKey(codes: readonly string[]): string {
  const named = [...new Set(codes)].filter(code => PITCH_NAMES[code]).map(code => `${PITCH_NAMES[code]} (${code})`);
  return named.length ? `Statcast pitch codes: ${named.join(", ")}.` : "";
}

export const countClassLabel = (id: string): string => COUNT_CLASSES[id]?.label || id;
export const countClassDefinition = (id: string, published: string): string => COUNT_CLASSES[id]?.definition || published;
