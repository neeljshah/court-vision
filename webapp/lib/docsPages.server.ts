// docsPages.server.ts -- build-time reader for the public documents that have a page of their
// own: docs/FAQ.md (/faq/) and CHANGELOG.md (/changelog/). The markdown is the only source: a
// page shows what the file says, in the file's order. A missing file, or one whose headings no
// longer parse, THROWS, so the build stops instead of publishing an empty page. ASCII only.
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";

const ROOT = join(process.cwd(), "..");
const REPO = "https://github.com/neeljshah/court-vision";
/** Documents that are pages of this site; every other relative link goes to GitHub. */
const PAGES: Record<string, string> = { "docs/FAQ.md": "/faq/", "CHANGELOG.md": "/changelog/" };

export type ListItem = { text: string; children: ListItem[] };
export type Block =
  | { kind: "p" | "quote" | "code"; text: string }
  | { kind: "list"; ordered: boolean; items: ListItem[] }
  | { kind: "table"; head: string[]; rows: string[][] };

/** A repository text file with LF line endings and without its navigation footer. */
export function readDoc(path: string): string {
  const md = readFileSync(join(ROOT, path), "utf-8").replace(/\r\n/g, "\n");
  const cut = md.indexOf("<!-- nav-footer -->");
  return cut < 0 ? md : md.slice(0, cut).replace(/\n---\s*$/, "\n");
}

/** One link target of the document `from` (a repo path): a site page, a GitHub URL, or unchanged. */
export function resolveDocHref(href: string, from: string, base = process.env.NEXT_PUBLIC_BASE_PATH || ""): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return href;
  const [path, hash] = href.split("#");
  const target = posix.normalize(posix.join(posix.dirname(from), path));
  const tail = hash ? `#${hash}` : "";
  if (PAGES[target] && !hash) return `${base}${PAGES[target]}`;
  return `${REPO}/${path.endsWith("/") ? "tree" : "blob"}/master/${target}${tail}`;
}

export const rewriteLinks = (md: string, from: string): string =>
  md.replace(/\]\(([^)\s]+)\)/g, (_m, href: string) => `](${resolveDocHref(href, from)})`);

const ITEM = /^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$/;
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

function parseList(lines: string[]): ListItem[] {
  const root: ListItem[] = [];
  const stack: { indent: number; items: ListItem[] }[] = [{ indent: 0, items: root }];
  for (const line of lines) {
    const m = ITEM.exec(line);
    if (!m) { // a wrapped line belongs to the item above it
      const items = stack[stack.length - 1].items;
      items[items.length - 1].text += ` ${line.trim()}`;
      continue;
    }
    const indent = m[1].length;
    while (stack.length > 1 && indent < stack[stack.length - 1].indent) stack.pop();
    const top = stack[stack.length - 1];
    const item: ListItem = { text: m[3].trim(), children: [] };
    if (indent > top.indent && top.items.length) {
      const items = top.items[top.items.length - 1].children;
      items.push(item);
      stack.push({ indent, items });
    } else top.items.push(item);
  }
  return root;
}

// ponytail: paragraphs, lists, fences, quotes and pipe tables only (all that these two files use);
// take a markdown parser if a document with more than that gets a page.
export function parseBlocks(md: string): Block[] {
  const out: Block[] = [];
  const lines = md.split("\n");
  let i = 0;
  const take = (ok: (l: string) => boolean) => { const from = i; while (i < lines.length && ok(lines[i])) i++; return lines.slice(from, i); };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim() || /^-{3,}\s*$/.test(l)) { i++; continue; }
    if (/^```/.test(l)) {
      i++;
      const body = take((x) => !/^```/.test(x));
      i++;
      out.push({ kind: "code", text: body.join("\n") });
    } else if (l.startsWith(">")) {
      out.push({ kind: "quote", text: take((x) => x.startsWith(">")).map((x) => x.replace(/^>\s?/, "")).join(" ") });
    } else if (l.startsWith("|")) {
      const [head, , ...rows] = take((x) => x.startsWith("|")).map(cells);
      out.push({ kind: "table", head, rows });
    } else if (ITEM.test(l)) {
      out.push({ kind: "list", ordered: Boolean(ITEM.exec(l)?.[2]), items: parseList(take((x) => x.trim() !== "" && !/^(```|>|\|)/.test(x))) });
    } else {
      out.push({ kind: "p", text: take((x) => x.trim() !== "" && !/^(```|>|\|)/.test(x) && !/^\s*[-*] /.test(x)).join(" ") });
    }
  }
  return out;
}

/** "# title", the text before the first heading of `level`, and that level's sections in order. */
function sections(md: string, level: string): { lead: string; parts: { head: string; body: string }[] } {
  const [lead, ...rest] = md.split(new RegExp(`^${level} `, "m"));
  return { lead, parts: rest.map((r) => { const nl = `${r}\n`.indexOf("\n"); return { head: r.slice(0, nl).trim(), body: r.slice(nl + 1) }; }) };
}

export type Question = { id: string; n: number; question: string; blocks: Block[] };
export type Faq = { title: string; lead: Block[]; groups: { id: string; title: string; questions: Question[] }[] };

export function parseFaq(source: string): Faq {
  const { lead, parts } = sections(rewriteLinks(source, "docs/FAQ.md"), "##");
  const title = /^# (.+)$/m.exec(lead)?.[1].trim() ?? "";
  const groups = parts.map((p, g) => ({
    id: `part-${g + 1}`,
    title: p.head,
    questions: sections(p.body, "###").parts.map((q) => {
      const m = /^(\d+)\.\s+(.+)$/.exec(q.head);
      if (!m) throw new Error(`docs/FAQ.md: a question without a number: "${q.head}"`);
      return { id: `q${m[1]}`, n: Number(m[1]), question: m[2], blocks: parseBlocks(q.body) };
    }),
  }));
  if (!title || !groups.length || groups.some((g) => !g.questions.length)) throw new Error("docs/FAQ.md: no title, or a part without questions");
  return { title, lead: parseBlocks(lead.replace(/^# .+$/m, "")), groups };
}
export const loadFaq = (): Faq => parseFaq(readDoc("docs/FAQ.md"));

// The site prints the withdrawn figures only on /evidence/retractions/ (lib/packetVerdicts), and no
// return figure anywhere. The changelog keeps both, with their withdrawal notes, as a record: a
// note that mentions returns or a withdrawn figure (the bare word "ROI" is enough), and every note
// under a "RETRACTED" heading, is counted here and left to the file.
export const HELD_BACK = /18\.38|\b0\.119|\+54\b|54\.57|78\.11|8\.94|\bROI\b|\bP&L\b|\$\s?\d|\bprofit|(?:beat|hit) rate|drawdown|\bbps\b/i;

export type ReleaseSection = { title: string; blocks: Block[]; held: number };
export type Release = {
  id: string; version: string; date: string; title: string; url: string | null;
  lead: Block[]; sections: ReleaseSection[]; entries: number; held: number;
};
export type Changelog = { title: string; releases: Release[] };

const wholeItem = (i: ListItem): string => [i.text, ...i.children.map(wholeItem)].join(" ");

/** Blocks without the lines HELD_BACK matches, and how many entries there were and were held. */
function screen(blocks: Block[], retracted = false): { blocks: Block[]; held: number; entries: number } {
  let held = 0, entries = 0;
  const kept: Block[] = [];
  for (const b of blocks) {
    if (b.kind === "list") {
      const items = b.items.filter((i) => !retracted && !HELD_BACK.test(wholeItem(i)));
      entries += b.items.length;
      held += b.items.length - items.length;
      if (items.length) kept.push({ ...b, items });
    } else if (retracted || HELD_BACK.test(b.kind === "table" ? JSON.stringify(b) : b.text)) held += 1;
    else kept.push(b);
  }
  return { blocks: kept, held, entries };
}

export function parseChangelog(source: string): Changelog {
  const urls = new Map([...source.matchAll(/^\[([^\]]+)\]: (\S+)$/gm)].map((m) => [m[1], m[2]]));
  const refs = source.search(/^\[[^\]]+\]: \S+$/m); // the link list and the old footer end the entries
  const { lead, parts } = sections(rewriteLinks(refs < 0 ? source : source.slice(0, refs), "CHANGELOG.md"), "##");
  const releases = parts.map((p): Release => {
    const m = /^\[([^\]]+)\](?: - (.+?))?(?: (?:--|\u2014) (.+))?$/.exec(p.head);
    if (!m) throw new Error(`CHANGELOG.md: a release heading that does not parse: "${p.head}"`);
    const body = sections(p.body, "###");
    const top = screen(parseBlocks(body.lead));
    const secs = body.parts.map((x) => ({ title: x.head, ...screen(parseBlocks(x.body), /retracted/i.test(x.head)) }));
    const date = m[2] ?? "";
    return {
      id: `v-${`${m[1]} ${/^\d/.test(m[1]) ? "" : date}`.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      version: m[1], date, title: m[3] ?? "", url: urls.get(m[1]) ?? null,
      lead: top.blocks, sections: secs.map(({ title, blocks, held }) => ({ title, blocks, held })),
      entries: secs.reduce((a, s) => a + s.entries, top.entries), held: secs.reduce((a, s) => a + s.held, top.held),
    };
  });
  if (!releases.length || !releases.some((r) => r.entries)) throw new Error("CHANGELOG.md: no release with entries");
  return { title: /^# (.+)$/m.exec(lead)?.[1].trim() ?? "Changelog", releases };
}
export const loadChangelog = (): Changelog => parseChangelog(readDoc("CHANGELOG.md"));

/** Open: not yet released, or dated from the release that made the public repository (0.19.0). */
export function splitReleases(releases: Release[]): [Release[], Release[]] {
  const cut = releases.findIndex((r) => r.version === "0.19.0");
  const at = cut < 0 ? Math.min(3, releases.length) : cut + 1;
  return [releases.slice(0, at), releases.slice(at)];
}
