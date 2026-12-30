// The site manifest cuts long module lines at 240 characters and adds "...". When the module's own
// file holds the same sentence in full, print that; otherwise return the line unchanged.
import { loadArtifact } from "@/lib/showcase.server";

export function fullLine(id: string, line: string): string {
  const cut = line.trimEnd();
  if (!cut.endsWith("...")) return line;
  const start = cut.slice(0, -3).trimEnd();
  const full = Object.values(loadArtifact(id) ?? {}).find((v): v is string => typeof v === "string" && v.startsWith(start) && v.length > start.length + 3);
  return full ?? line;
}
