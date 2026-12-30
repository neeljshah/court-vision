// SoccerFault -- the known fault behind the soccer over/under row, printed wherever that row is shown.
// The record is docs/KNOWN_LIMITATIONS.md; remove this only when a corrected run is published.
import { githubDoc } from "@/components/shell/nav";

export function SoccerFault() {
  return (
    <span data-testid="soccer-fault">
      <b className="text-foreground">The soccer row is provisional.</b> I found on 27 December 2026 that its goal average could include results
      from earlier the same day. A corrected run is not published yet.{" "}
      <a href={githubDoc("docs/KNOWN_LIMITATIONS.md")} className="text-foreground underline underline-offset-2">Known limitations</a>
    </span>
  );
}
