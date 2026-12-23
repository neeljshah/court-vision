// FillLink -- the matchup label of a paper row; a forward fill (channel paper_ingame,
// one exported /paper/<id>/ page each) links to its detail page via the shared id chain.
// Several fills share one game, so the link's accessible name adds the contract side, time and units.
import Link from "next/link";
import type { PaperTrailRow } from "@/lib/p5api";
import { humanizeMatchup } from "@/lib/betdesc";
import { paperDetailHref } from "@/lib/paperLinks";
import { contractSide, fillParam } from "./paperIds";

export function FillLink({ row }: { row: PaperTrailRow }) {
  const label = humanizeMatchup(row.matchup || row.game_id);
  if (row.channel !== "paper_ingame") return <span className="font-medium">{label}</span>;
  const side = [contractSide(row), row.side || "side not published"].filter(Boolean).join(" ");
  return (
    <Link href={paperDetailHref(fillParam(row))} prefetch={false} className="font-medium underline">
      {label}
      <span className="sr-only">{`, ${side}, ${row.ts ? row.ts.slice(0, 19).replace("T", " ") + " UTC" : "time not published"}${row.stake_units != null ? `, ${row.stake_units} units` : ""}`}</span>
    </Link>
  );
}
