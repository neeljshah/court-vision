// Browser loader for the prepared answers. One download per visit, shared by the search box and
// the topic browser; a failed download is forgotten so the reader can try again.
import type { AskEntry } from "./askSearch";

export const ASK_CORPUS_PATH = "/analytics/ask/corpus.json";
let pending: Promise<AskEntry[]> | null = null;

export function askCorpusUrl(): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${ASK_CORPUS_PATH}`;
}

export function loadAskCorpus(): Promise<AskEntry[]> {
  pending ??= fetch(askCorpusUrl())
    .then(async response => {
      if (!response.ok) throw new Error(`Prepared answers: HTTP ${response.status}`);
      const body = await response.json() as { entries?: AskEntry[] };
      if (!Array.isArray(body.entries) || !body.entries.length) throw new Error("Prepared answers: empty file");
      return body.entries;
    })
    .catch(error => { pending = null; throw error; });
  return pending;
}
