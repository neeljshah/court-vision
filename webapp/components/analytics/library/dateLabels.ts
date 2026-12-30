import type { LibraryEntry } from "@/lib/analytics/libraryTypes";

/** What a library entry's date stands for. A source file can carry its data's date or only the date it was calculated. */
export function libraryDateLabel({ kind, dateKind }: Pick<LibraryEntry, "kind" | "dateKind">): string {
  if (kind !== "source") return "Snapshot";
  return { source: "Source as of", snapshot: "Snapshot generated", window: "Observation window", published: "Published date" }[dateKind || "published"];
}
