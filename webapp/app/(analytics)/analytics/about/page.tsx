// About -- what CourtVision Analytics is, the three Scout tiers, MCP pointer,
// builder credit, methodology pointer. Pure static prose: no
// staged JSON needed, so no data/ read at build (IA Sec 5 fresh-clone rule is
// automatically satisfied -- nothing here can be missing on a clone).
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/about/", {
  title: "About the analytics",
  description:
    "What CourtVision Analytics is, the three Scout AI tiers, and who built it.",
});

const section: CSSProperties = { padding: "56px 0", borderTop: "1px solid var(--rule)" };
const h2: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 500,
  fontSize: 30,
  letterSpacing: "-.01em",
  color: "var(--ink)",
  marginBottom: 16,
};
const lede: CSSProperties = { fontSize: 16.5, lineHeight: 1.7, color: "var(--ink-2)", maxWidth: "62ch" };
const card: CSSProperties = {
  background: "var(--paper-raised)",
  border: "1px solid var(--rule)",
  borderRadius: "var(--radius-card)",
  boxShadow: "var(--shadow-card)",
  padding: "20px 22px",
};

const TIERS = [
  {
    n: "1",
    name: "Scout notes",
    where: "on most module pages and on entity pages",
    body:
      "A precomputed, receipt-cited note read from a committed insight file. No runtime compute -- if there is no verified read, it says so (\"Scout has no verified read on this yet\") instead of guessing.",
  },
  {
    n: "2",
    name: "Ask Scout",
    where: "on the Ask Scout page, linked from the main site header",
    body:
      "A client-side router: your question is keyword/entity-matched against a precomputed answer corpus. No LLM, no network call. Honest NO_DATA fallback when nothing matches.",
  },
  {
    n: "3",
    name: "Connect your own Claude",
    where: "MCP server, private distribution",
    body:
      "A Claude session can query the CourtVision MCP server through 9 tools (ask, scouting_report, comparables, matchup_preview, win_probability, injury_report, analytics_receipts, run_burst, system_health). The server is in the private repository and cannot be run from the public clone; only its interface is documented publicly.",
  },
];

export default function AboutPage() {
  return (
    <div className="wrap" style={{ paddingTop: 48, paddingBottom: 24 }}>
      <p className="overline">About</p>
      <h1 style={{ ...h2, fontSize: 40, marginTop: 8 }}>What CourtVision Analytics is</h1>
      <p style={lede}>
        CourtVision makes probability forecasts for NBA, MLB, soccer and tennis games and publishes
        how they scored, with the source artifact beside each headline figure. Pregame, the model
        trails the devigged closing price on MLB moneyline and soccer over/under 2.5; on NBA
        moneyline the interval includes zero, so we cannot tell. None of the 60 candidate signal
        classes has shipped. How each number is checked:{" "}
        <Link href="/methodology/">Methodology</Link>
      </p>

      <section style={section} aria-labelledby="tiers-h">
        <h2 id="tiers-h" style={h2}>The three Scout tiers</h2>
        <p style={{ ...lede, marginBottom: 24 }}>
          &ldquo;Scout&rdquo; is CourtVision&rsquo;s AI presence, shown as a ladder from
          precomputed notes to a connected Claude session. Each tier is labeled for
          exactly what it can and cannot do.
        </p>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
          {TIERS.map((t) => (
            <div key={t.n} style={card}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                <span className="mono" style={{ fontSize: 12, color: "var(--signal-ink)" }}>Tier {t.n}</span>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--ink)" }}>{t.name}</span>
              </div>
              <p style={{ fontSize: 12.5, color: "var(--ink-3)", marginBottom: 10 }}>{t.where}</p>
              <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)" }}>{t.body}</p>
            </div>
          ))}
        </div>
        <p style={{ ...lede, marginTop: 20, fontSize: 14.5 }}>
          The interface is documented in{" "}
          <a href="https://github.com/neeljshah/court-vision/blob/master/docs/MCP_QUICKSTART.md">docs/MCP_QUICKSTART.md</a>.
          The server is in the private repository, so it cannot be run from the public clone. Tier 2
          is public: <Link href="/analytics/ask" prefetch={false}>Ask Scout &rarr;</Link>
        </p>
      </section>

      <section style={{ ...section, paddingBottom: 8 }} aria-labelledby="builder-h">
        <h2 id="builder-h" style={h2}>Built by</h2>
        <p style={lede}>
          <a href="https://neelshahportfolio.netlify.app" target="_blank" rel="noreferrer noopener">
            Neel Shah
          </a>{" "}
          &mdash; one person directing Claude and Codex agents; he set the goals, the validation rules and the
          acceptance bars, and agents wrote most of the code, tests and documentation. Contact:{" "}
          <a href="mailto:neeljshah22@gmail.com">neeljshah22@gmail.com</a>.
        </p>
      </section>
    </div>
  );
}
