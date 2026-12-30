// sampleTrails.server.ts -- build-time reader of public/soccer-tracking/sample_output.csv, the public
// 20-second sample (metres from the centre spot; y grows downwards). The ball is left out: its marks
// can jump across the pitch. No speed or distance is computed, as the football page asks.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const SAMPLE_CSV = "public/soccer-tracking/sample_output.csv";
export const FRAME_SVG = "public/tracking/frame.svg";
/** The match the sample comes from, as the drawn frame's <title> names it (all before ": one frame"). */
export function matchTitle(svg: string = readFileSync(join(process.cwd(), FRAME_SVG), "utf-8")): string {
  const m = /<title>([^<]+?): /.exec(svg);
  if (!m) throw new Error(`${FRAME_SVG}: the title names no match`);
  return m[1];
}
export type Point = [number, number];
export type NamedPlayer = { team: string; shirt: string; name: string; moments: number; last: Point };
export type SampleTrails = {
  moments: number;
  paths: { team: string; points: Point[] }[];
  players: NamedPlayer[];
  clubDots: number;
  namedDots: number;
};

export function parseTrails(csv: string): SampleTrails {
  const rows = csv.trim().split(/\r?\n/).slice(1).map((l) => {
    const [t, dot, team, shirt, name, x, y] = l.split(",");
    return { t: Math.round(Number(t) * 10), dot, team, shirt, name, p: [Number(x), Number(y)] as Point };
  });
  const times = [...new Set(rows.map((r) => r.t))].sort((a, b) => a - b);
  const step = times[1] - times[0];
  const club = rows.filter((r) => r.team && r.team !== "official");
  const open = new Map<string, { t: number; path: { team: string; points: Point[] } }>();
  const paths: SampleTrails["paths"] = [];
  const who = new Map<string, { seen: Set<number>; p: NamedPlayer }>();
  for (const r of club) {
    const was = open.get(r.dot);
    if (was && r.t - was.t <= step) { was.path.points.push(r.p); was.t = r.t; }
    else { // a lost dot starts a new path: a gap is never bridged
      const path = { team: r.team, points: [r.p] };
      paths.push(path);
      open.set(r.dot, { t: r.t, path });
    }
    if (!r.name) continue;
    const key = `${r.team}|${r.name}`;
    const w = who.get(key) ?? { seen: new Set<number>(), p: { team: r.team, shirt: r.shirt, name: r.name, moments: 0, last: r.p } };
    w.seen.add(r.t);
    w.p = { ...w.p, moments: w.seen.size, last: r.p };
    who.set(key, w);
  }
  if (!paths.length || !who.size || rows.some((r) => !r.p.every(Number.isFinite))) throw new Error(`${SAMPLE_CSV}: no usable rows`);
  return {
    moments: times.length, paths,
    players: [...who.values()].map((w) => w.p).sort((a, b) => b.moments - a.moments || a.name.localeCompare(b.name)),
    clubDots: club.length, namedDots: club.filter((r) => r.name).length,
  };
}

export const loadTrails = (): SampleTrails => parseTrails(readFileSync(join(process.cwd(), SAMPLE_CSV), "utf-8"));
