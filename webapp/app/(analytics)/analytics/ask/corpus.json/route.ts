// The prepared answers as one static JSON file (exported next to the page, like search-index.json).
// The page fetches it on the first search, so opening /analytics/ask/ does not download it.
import { loadScoutCorpus } from "@/lib/analytics/scoutCorpus.server";

export const dynamic = "force-static";

export function GET() {
  return Response.json({ entries: loadScoutCorpus() });
}
