import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import mlbSnapshot from "@/public/demo-data/api_predict_mlb.json";
import nbaSnapshot from "@/public/demo-data/api_predict_nba.json";
import soccerIntlSnapshot from "@/public/demo-data/api_predict_soccer_intl.json";

const getPredict = vi.fn();
const bestbets = vi.fn();

vi.mock("@/lib/api", () => ({
  HONEST_DISCLAIMER: "honest disclaimer",
  api: {
    getPredict: (...args: unknown[]) => getPredict(...args),
    bestbets: (...args: unknown[]) => bestbets(...args),
  },
  isUnavailable: (value: { status?: string }) => value.status === "unavailable",
}));

vi.mock("@/lib/board", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/board")>()),
  fetchSlate: vi.fn().mockResolvedValue(null),
}));

vi.mock("../SlateAgeBar", () => ({
  SlateAgeBar: ({ generatedAt }: { generatedAt: string | null }) => (
    <span data-testid="slate-age">{generatedAt}</span>
  ),
}));

afterEach(() => {
  getPredict.mockReset();
  bestbets.mockReset();
  window.history.replaceState(null, "", "/games/");
  vi.unstubAllEnvs();
  vi.resetModules();
});

function emptyEnvelope(sport: string, overrides = {}) {
  return { status: "ok", sport, generated_at: null, predictions: [], ...overrides };
}

async function importGames(snapshot: boolean) {
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", snapshot ? "snapshot" : "");
  vi.resetModules();
  const [{ default: GamesPage }, { SlateCards }] = await Promise.all([
    import("../page"),
    import("../SlateCards"),
  ]);
  return { GamesPage, SlateCards };
}

const record = {
  sport: "mlb",
  game_id: "published-game",
  home: "Home",
  away: "Away",
  tipoff: "2026-07-26T16:10Z",
  pregame_probs: { home_ml: 0.6, away_ml: 0.4 },
  markets: [],
  leak_guard: { in_sample: false },
  produced_at: null,
};

describe("Games snapshot labels", () => {
  it("labels the page and empty slate as a published snapshot", async () => {
    getPredict.mockImplementation((sport: string) => Promise.resolve(emptyEnvelope(sport)));
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { GamesPage, SlateCards } = await importGames(true);

    const page = render(await GamesPage());
    expect(screen.getByText("snapshot of 2026-07-16, not live")).toBeInTheDocument();
    expect(screen.getByRole("note").textContent).toMatch(/Archived snapshot\. This board was captured on 2026-07-16 and is not updated\./);
    page.unmount();

    render(<SlateCards slateAsOf="2026-07-16T01:45:31Z" />);
    await waitFor(() =>
      expect(screen.getByText("no snapshot games")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("slate-empty").textContent)
      .toBe("No games on the published slate (snapshot as of 2026-07-16)");
    expect(screen.getAllByText("There are no MLB games in the published data captured 2026-07-16.")).not.toHaveLength(0);
  });

  it("keeps live labels in normal mode", async () => {
    getPredict.mockImplementation((sport: string) => Promise.resolve(emptyEnvelope(sport)));
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { GamesPage, SlateCards } = await importGames(false);

    const page = render(await GamesPage());
    expect(screen.getByText("today's slate")).toBeInTheDocument();
    page.unmount();

    render(<SlateCards />);
    await waitFor(() => expect(screen.getByText("no live games")).toBeInTheDocument());
    expect(screen.getAllByText(/no games live now/i)).not.toHaveLength(0);
  });

  it("keeps published NBA and soccer-intl withholding notes and timestamps verbatim", async () => {
    getPredict.mockImplementation((sport: string) =>
      Promise.resolve(
        sport === "nba"
          ? nbaSnapshot
          : sport === "soccer_intl"
            ? soccerIntlSnapshot
          : emptyEnvelope(sport),
      ),
    );
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);

    render(<SlateCards />);
    await waitFor(() =>
      expect(screen.getByText(nbaSnapshot.note)).toBeInTheDocument(),
    );
    expect(screen.getByText(soccerIntlSnapshot.note)).toBeInTheDocument();
    expect(screen.getAllByTestId("slate-age").map((node) => node.textContent)).toContain(
      nbaSnapshot.generated_at,
    );
    expect(screen.getAllByTestId("slate-age").map((node) => node.textContent)).toContain(
      soccerIntlSnapshot.generated_at,
    );
  });

  it("withholds the archived MLB rows whose home and away are reversed, and says so", async () => {
    getPredict.mockImplementation((sport: string) =>
      Promise.resolve(sport === "mlb" ? mlbSnapshot : emptyEnvelope(sport)),
    );
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);

    render(<SlateCards />);
    await waitFor(() =>
      expect(screen.getByText(`${mlbSnapshot.predictions.length - 8} snapshot games`)).toBeInTheDocument(),
    );
    expect(screen.getByText(/^8 archived MLB games are not shown: the snapshot lists their home and away teams in reverse, and the model's probabilities were computed on that reversed order\.$/)).toBeInTheDocument();
    // Ticker SDKC is San Diego at Kansas City; BALHOU is stored the right way round and stays.
    expect(screen.queryByRole("article", { name: "Kansas City Royals at San Diego Padres" })).toBeNull();
    expect(screen.getByRole("article", { name: "Baltimore Orioles at Houston Astros" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Los Angeles Dodgers at New York Yankees" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Los Angeles D |New York [YM]\b/);
  });

  it("opens on the first sport with games and keeps the visitor's own tab", async () => {
    getPredict.mockImplementation((sport: string) => Promise.resolve(
      sport === "mlb" || sport === "soccer" ? emptyEnvelope(sport, { predictions: [{ ...record, sport }] }) : emptyEnvelope(sport)));
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);
    const shown = () => [...document.querySelectorAll('[id^="slate-"]:not([hidden])')].map((el) => el.id);

    const first = render(<SlateCards />);
    await waitFor(() => expect(shown()).toEqual(["slate-mlb"]));
    expect(screen.getByRole("link", { name: "MLB 1" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "NBA no games" })).toHaveAttribute("href", "#slate-nba");

    window.history.replaceState(null, "", "#slate-nba");
    fireEvent(window, new HashChangeEvent("hashchange"));
    await waitFor(() => expect(shown()).toEqual(["slate-nba"]));
    first.unmount();
    render(<SlateCards />);
    await waitFor(() => expect(shown()).toEqual(["slate-nba"]));
  });

  it("one line, not five empty boxes, stands in until the games are read", async () => {
    getPredict.mockImplementation((sport: string) => Promise.resolve(emptyEnvelope(sport, sport === "mlb" ? { predictions: [record] } : {})));
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);
    window.history.replaceState(null, "", "#");
    render(<SlateCards />);
    expect(screen.getByTestId("slate-waiting").querySelector("a")).toHaveAttribute("href", "#board-tables");
    expect(document.querySelectorAll('[id^="slate-"]')).toHaveLength(0);
    await waitFor(() => expect(screen.queryByTestId("slate-waiting")).toBeNull());
  });

  it("renders a transport unavailable response as an error", async () => {
    getPredict.mockImplementation((sport: string) =>
      Promise.resolve(
        sport === "nba"
          ? { status: "unavailable", reason: "transport unavailable" }
          : emptyEnvelope(sport),
      ),
    );
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);

    render(<SlateCards />);
    await waitFor(() => expect(screen.getByText("transport unavailable")).toBeInTheDocument());
  });

  it("links only published snapshot details and fails closed without a manifest", async () => {
    const unlistedRecord = { ...record, game_id: "unlisted-game" };
    getPredict.mockImplementation((sport: string) =>
      Promise.resolve(sport === "mlb" ? emptyEnvelope(sport, { predictions: [record, unlistedRecord] }) : emptyEnvelope(sport)),
    );
    bestbets.mockResolvedValue({ status: "unavailable", reason: "no best bets" });
    const { SlateCards } = await importGames(true);
    const { rerender } = render(
      <SlateCards publishedGames={[{ sport: "mlb", game_id: "published-game" }]} />,
    );

    await waitFor(() =>
      expect(screen.getByRole("link", { name: /away at home/i })).toHaveAttribute(
        "href",
        "/games/mlb/published-game",
      ),
    );
    expect(screen.getAllByRole("link", { name: /away at home/i })).toHaveLength(1);
    // The export holds no decision feed: no decision chip and no legend for one.
    expect(screen.queryByText(/decision unavailable/i)).toBeNull();
    expect(screen.queryByText(/detail not published/i)).toBeNull();
    expect(screen.getAllByText(/^1 of these 2 games opens a full page/)).toHaveLength(1);

    rerender(<SlateCards />);
    expect(screen.queryByRole("link", { name: /away at home/i })).toBeNull();
    expect(screen.getAllByText(/^None of these games opens a full page/)).toHaveLength(1);

    rerender(<SlateCards publishedGames={[]} />);
    expect(screen.queryByRole("link", { name: /away at home/i })).toBeNull();
  });
});
