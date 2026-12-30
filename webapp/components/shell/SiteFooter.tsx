// components/shell/SiteFooter.tsx -- the ONE site footer: evidence links, contact, and
// the snapshot as-of line. Server-safe (no hooks); the layouts pass the dates in.
import Link from "next/link";
import { CONTACT_EMAIL, GITHUB, PORTFOLIO, githubDoc } from "./nav";
import { basePath } from "@/lib/seo/meta";
import { snapshotLine, type SnapshotDates } from "./snapshot.server";
import s from "./shell.module.css";

// static: a plain HTML page in public/ (outside the router), so a plain <a> with the basePath.
const EVIDENCE_LINKS: Array<{ label: string; href: string; external?: boolean; static?: boolean }> = [
  { label: "Evidence packet", href: githubDoc("docs/JOB_EVIDENCE_PACKET.md"), external: true },
  { label: "Receipts", href: "/receipts/" },
  { label: "Reproduce", href: githubDoc("REPRODUCE.md"), external: true },
  { label: "Check a result yourself", href: "/verify/" },
  { label: "Questions a reviewer asks", href: "/faq/" },
  { label: "What changed", href: "/changelog/" },
  { label: "Retraction record", href: "/evidence/retractions/" },
  { label: "Model cards", href: "/desk/model-cards/" },
  { label: "Methodology", href: "/methodology/" },
  { label: "Paper record (simulated fills)", href: "/paper-trading/" },
  { label: "Desk health", href: "/desk/health/" },
  { label: "Analytics by question", href: "/analytics/" },
  { label: "Findings", href: "/analytics/findings/" },
  { label: "Rejected ideas (graveyard)", href: "/graveyard/" },
  { label: "About", href: "/about/" },
  { label: "Football tracking", href: "/soccer-tracking/", static: true },
  { label: "Football tracking: the numbers in depth", href: "/soccer-tracking/details/", static: true },
  { label: "Football tracking: the players", href: "/soccer-tracking/players/", static: true },
  { label: "Football tracking: match by match", href: "/soccer-tracking/matches/", static: true },
  { label: "Tracking plan by sport", href: "/tracking/", static: true },
  { label: "Basketball tracking: every check", href: "/tracking/basketball/", static: true },
];

export function SiteFooter({ dates }: { dates: SnapshotDates }) {
  const asOf = snapshotLine(dates);
  return (
    <footer className={s.footer}>
      <div className={s.footInner}>
        <p>
          CourtVision is a calibrated sports forecaster that publishes its own scorecard against the
          market. Paper units only; it is not a betting product.
        </p>
        <nav aria-label="Footer">
          <ul>
            {EVIDENCE_LINKS.map((l) => (
              <li key={l.label}>
                {l.external ? <a href={l.href}>{l.label}</a> : l.static ? <a href={`${basePath()}${l.href}`}>{l.label}</a> : <Link href={l.href} prefetch={false}>{l.label}</Link>}
              </li>
            ))}
          </ul>
        </nav>
        <ul aria-label="Contact">
          <li>Neel Shah</li>
          <li><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
          <li><a href={GITHUB}>GitHub</a></li>
          <li><a href={PORTFOLIO}>Portfolio</a></li>
        </ul>
        <p>{asOf ? `Static snapshot: ${asOf}.` : "Static snapshot; no live data."}</p>
        {/* Backed by scripts/third-party-requests.mjs (every request same-origin, no cookie set);
            fonts are self-hosted by next/font at build time. */}
        <p>No analytics, no cookies, no third-party requests.</p>
      </div>
    </footer>
  );
}

export default SiteFooter;
