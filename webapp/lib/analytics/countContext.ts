type RecordValue = Record<string, unknown>;

export interface CountPitchMix {
  pitchType: string;
  n: number | null;
  pct: number;
  sourceIndex?: number;
}

/** Outcome rates remain source fractions; display consumers convert them to percentages. */
export interface CountOutcomeProxies {
  nType: number | null;
  strikeRate: number | null;
  ballRate: number | null;
  inplayRate: number | null;
  nZone: number | null;
  inZoneRate: number | null;
}

export interface CountContextClass {
  id: string;
  definition: string;
  overlapping: boolean;
  n: number | null;
  pitchTypeN: number | null;
  pitchMix: CountPitchMix[];
  sourceIndex?: number;
  remainderPct: number | null;
  remainderN: number | null;
  missingN: number | null;
  outcomes: CountOutcomeProxies;
}

export interface CountContextData {
  classes: CountContextClass[];
  asOf: string | null;
}

function record(value: unknown): RecordValue | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function outcomesFrom(value: unknown): CountOutcomeProxies {
  const raw = record(value);
  return {
    nType: numberOrNull(raw?.n_type), strikeRate: numberOrNull(raw?.strike_rate_type_S),
    ballRate: numberOrNull(raw?.ball_rate), inplayRate: numberOrNull(raw?.inplay_rate_type_X),
    nZone: numberOrNull(raw?.n_zone), inZoneRate: numberOrNull(raw?.in_zone_rate),
  };
}

function validCount(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

/** Use classified pitch counts before rounding. An incomplete list cannot give a remainder. */
function remainder(mix: CountPitchMix[], total: number | null, length: number) {
  if (!validCount(total) || total === 0 || !length || length !== mix.length) return null;
  const seen = new Set<string>();
  let sum = 0;
  for (const { pitchType, n, pct } of mix) {
    if (!pitchType.trim() || seen.has(pitchType) || !validCount(n) || Math.abs(100 * n / total - pct) > 0.005) return null;
    seen.add(pitchType);
    sum += n;
  }
  return sum <= total ? total - sum : null;
}

function classFrom(value: unknown, sourceIndex: number): CountContextClass | null {
  const raw = record(value);
  const id = typeof raw?.class === "string" ? raw.class : null;
  if (!raw || !id) return null;
  const pitchMix = Array.isArray(raw.pitch_mix_top) ? raw.pitch_mix_top.map((item, index): CountPitchMix | null => {
    const pitch = record(item);
    const pct = numberOrNull(pitch?.pct);
    return pitch && typeof pitch.pitch_type === "string" && pct !== null
      ? { sourceIndex: index, pitchType: pitch.pitch_type, n: numberOrNull(pitch.n), pct } : null;
  }).filter((item): item is CountPitchMix => item !== null) : [];
  const n = numberOrNull(raw.n), pitchTypeN = numberOrNull(raw.pitch_type_n);
  const missingN = validCount(n) && validCount(pitchTypeN) && pitchTypeN <= n ? n - pitchTypeN : null;
  const remainderN = missingN === null ? null : remainder(pitchMix, pitchTypeN, Array.isArray(raw.pitch_mix_top) ? raw.pitch_mix_top.length : 0);
  return {
    id, definition: typeof raw.definition === "string" ? raw.definition : "Not published",
    sourceIndex, overlapping: raw.overlapping === true, n, pitchTypeN, missingN,
    pitchMix, remainderN, remainderPct: remainderN !== null && pitchTypeN ? Number((100 * remainderN / pitchTypeN).toFixed(2)) : null,
    outcomes: outcomesFrom(raw.outcome_proxies),
  };
}

/** Parses the published count-class snapshot without rescaling percentages or denominators. */
export function buildCountContext(value: unknown): CountContextData {
  const raw = record(value);
  const classes = Array.isArray(raw?.by_leverage_class)
    ? raw.by_leverage_class.map(classFrom).filter((item): item is CountContextClass => item !== null) : [];
  return { classes, asOf: typeof raw?.as_of === "string" ? raw.as_of : null };
}

export function countClassById(data: CountContextData, id: string): CountContextClass | undefined {
  return data.classes.find(item => item.id === id);
}
