import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/(analytics)/analytics/ask/corpus.json/route";
import AskPage from "@/app/(analytics)/analytics/ask/page";
import { loadScoutCorpus } from "@/lib/analytics/scoutCorpus.server";
import { answerDate, askCoverage } from "@/lib/analytics/askTopics";
import { AskSearch } from "./AskSearch";
import { AskTopics } from "./AskTopics";

const entries = loadScoutCorpus();
const respond = (ok: boolean) => vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => ({ entries }) }));

describe("Ask page without the corpus in its HTML", () => {
  beforeEach(() => window.history.replaceState(null, "", "/analytics/ask/"));
  afterEach(() => vi.unstubAllGlobals());

  it("publishes every answer in the static file and keeps the page small", async () => {
    expect((await GET().json()).entries).toEqual(JSON.parse(JSON.stringify(entries)));
    const html = renderToString(<AskPage />);
    expect(html.length).toBeLessThan(120_000);
    expect(html).toContain("<noscript>");
    expect(html.match(/class="ask-pills"><button/g)).toHaveLength(3);
    expect((html.match(/class="ask-pills">.*?<\/div>/g) || []).join("").match(/<button/g)).toHaveLength(6);
    expect(html).toContain("read every answer about the pregame soccer over/under 2.5 result as provisional");
    expect(html).toContain("/analytics/ask/corpus.json");
  });

  it("counts topics from the entries and shows a source and a date line on each sample", () => {
    const coverage = askCoverage(entries);
    expect(coverage.topics.reduce((sum, topic) => sum + topic.count, 0)).toBe(entries.length);
    expect(Object.values(coverage.statuses).reduce((a, b) => a + b, 0)).toBe(entries.length);
    expect(coverage.topics.every(topic => topic.label !== topic.key)).toBe(true);
    render(<AskTopics coverage={coverage} />);
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(coverage.topics.length);
    cards.forEach((card, i) => {
      const { sample } = coverage.topics[i];
      expect(card).toHaveTextContent(`Source: ${sample.a.source_artifact}`);
      expect(card).toHaveTextContent(answerDate(sample));
    });
  });

  it("recovers from a failed download, then answers the submitted question", async () => {
    vi.stubGlobal("fetch", respond(false));
    render(<AskSearch tours={[]} total={entries.length} />);
    const question = entries[0].q;
    fireEvent.change(screen.getByLabelText("Ask Scout a question"), { target: { value: question } });
    fireEvent.click(screen.getByRole("button", { name: "Search Scout's cited answers" }));
    expect(await screen.findByText(/could not be loaded/)).toBeVisible();
    const working = respond(true);
    vi.stubGlobal("fetch", working);
    fireEvent.click(screen.getByRole("button", { name: "Search Scout's cited answers" }));
    expect(await screen.findByLabelText("Cited answer")).toHaveTextContent(question);
    expect(new URLSearchParams(window.location.search).get("q")).toBe(question);
    expect(working).toHaveBeenCalledTimes(1);
  });

  it("lists every answer of a chosen topic", async () => {
    vi.stubGlobal("fetch", respond(true));
    const topic = askCoverage(entries).topics[0];
    render(<AskTopics coverage={askCoverage(entries)} />);
    fireEvent.click(within(screen.getByRole("group", { name: "Prepared answers by topic" })).getByRole("button", { name: new RegExp(topic.label) }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(`of ${topic.count}.`));
    while (screen.queryByRole("button", { name: /^Show \d+ more$/ })) fireEvent.click(screen.getByRole("button", { name: /^Show \d+ more$/ }));
    expect(screen.getAllByRole("article")).toHaveLength(topic.count);
  });

  it("points at the file the build exports", () => {
    expect(readFileSync(join(process.cwd(), "app/(analytics)/analytics/ask/corpus.json/route.ts"), "utf8")).toContain("force-static");
  });
});
