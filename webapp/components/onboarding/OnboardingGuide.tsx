"use client";

// OnboardingGuide -- the "what is this & how to read it" dialog body. Split out
// of OnboardingOverlay so the Radix Dialog primitive and this copy are
// dynamic-imported on the first Help press instead of shipping with every
// terminal page (AppShell renders the overlay in the root layout). Copy is
// unchanged; honest framing only (units not $, calibration not edge).
//
// ASCII only. <= 300 LOC.

import Link from "next/link";
import type { RefObject } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { basePath } from "@/lib/seo/meta";

// One honest line of "what this page is for" per product area. These mirror the
// Nav links so a reader can map the tour to the menu. No numbers, no $.
// static: a plain HTML page in public/ (outside the router), so a plain <a> with the basePath.
const PAGE_GUIDE: { href: string; label: string; purpose: string; static?: boolean }[] = [
  {
    href: "/",
    label: "Home",
    purpose:
      "The front door: pregame results against the closing price, three pages to open first, what I " +
      "withdrew, the forward paper record and the in-game scoreboard.",
  },
  {
    href: "/soccer-tracking/",
    label: "Football tracking",
    purpose: "Player positions on a pitch map from TV footage, with the checks and what is not measured.",
    static: true,
  },
  {
    href: "/analytics/calibration",
    label: "Calibration",
    purpose: "Whether forecasts come true as often as they say, by sport.",
  },
  {
    href: "/games",
    label: "Games",
    purpose:
      "Games in the published July 2026 snapshot, as cards. Open a game for the pregame " +
      "forecast, the market prices captured then, and the signals tested for that sport.",
  },
  {
    href: "/desk",
    label: "Desk",
    purpose:
      "The paper desk (PAPER ONLY): priced games from the published nights, exposure in UNITS " +
      "(not dollars), and the recorder's status -- never money advice.",
  },
  {
    href: "/paper-trading",
    label: "Paper record",
    purpose:
      "Paper fills from the listed nights, as counts and contracts. No closing-line " +
      "reading exists yet. Calibration is the claim; there is no profit claim.",
  },
  {
    href: "/desk/health",
    label: "Desk health",
    purpose:
      "The paper desk's recorder heartbeats, host uptime, module self-checks, open issues " +
      "and nightly steps.",
  },
  {
    href: "/how-it-works",
    label: "How it works",
    purpose:
      "The funnel and validation discipline explained in plain language, with a " +
      "published example -- never a fabricated game.",
  },
  {
    href: "/evidence",
    label: "Evidence",
    purpose: "What was built or measured, how it was checked, and the file behind it.",
  },
  {
    href: "/evidence/retractions",
    label: "Retraction record",
    purpose: "Figures withdrawn, why each one failed, and the wording that replaced it.",
  },
];

// The four honest rails every reader should know before reading any number.
const RAILS: { term: string; line: string }[] = [
  {
    term: "Units, not dollars",
    line: "Every size is an abstract UNIT (probability-derived). There is no $ field anywhere.",
  },
  {
    term: "Calibration, not a market edge",
    line: "The honest result is calibration: the model trails the devigged close on MLB moneyline and soccer O/U 2.5, and on NBA moneyline the interval includes zero, so we cannot tell. No profit edge is claimed.",
  },
  {
    term: "The model does not change itself",
    line: "An automatic recalibration step is built but switched off. A person has to turn it on.",
  },
  {
    term: "No real money",
    line: "Paper mode only. There is no path to a real order, and no signal has been shown to do better than the closing price.",
  },
];


export function OnboardingGuide({ open, setOpen, returnFocusTo }: {
  open: boolean; setOpen: (open: boolean) => void; returnFocusTo?: RefObject<HTMLElement>;
}) {
  return (
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-none border-border bg-card shadow-none"
        // No Dialog.Trigger here: without this Radix hands focus to nothing and it lands on <body>.
        onCloseAutoFocus={(e) => {
          if (!returnFocusTo?.current) return;
          e.preventDefault();
          returnFocusTo.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle className="microlabel text-foreground">
            What is this &amp; how to read it
          </DialogTitle>
          <DialogDescription className="text-faint">
            CourtVision makes probability forecasts for games and scores them against
            the market price. Four things to know before reading a number, then a page map.
          </DialogDescription>
        </DialogHeader>

        {/* Honest rails -- the framing that governs every number. */}
        <section aria-label="Honest framing">
          <h3 className="microlabel mb-2">Before you read a number</h3>
          <ul className="flex flex-col gap-2">
            {RAILS.map((r) => (
              <li
                key={r.term}
                className="border border-border bg-surface-1 p-2.5 text-xs"
              >
                <span className="font-data font-medium text-foreground">{r.term}.</span>{" "}
                <span className="text-faint">{r.line}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Page map -- one honest purpose line per product area. */}
        <section aria-label="Page guide" className="mt-1">
          <h3 className="microlabel mb-2">Where to look</h3>
          <ul className="flex flex-col gap-1.5">
            {PAGE_GUIDE.map((p) => {
              const props = {
                onClick: () => setOpen(false),
                className: cn(
                  "block border border-border px-2.5 py-2 text-xs transition-colors",
                  "hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                ),
                children: (
                  <>
                    <span className="font-data font-medium text-foreground">{p.label}</span>
                    <span className="ml-2 text-faint">{p.purpose}</span>
                  </>
                ),
              };
              return <li key={p.href}>{p.static ? <a href={`${basePath()}${p.href}`} {...props} /> : <Link href={p.href} {...props} />}</li>;
            })}
          </ul>
        </section>

        <p className="mt-1 text-[11px] leading-relaxed text-faint">
          This guide is dismissible and non-blocking. Re-open it any time with
          the &quot;?&quot; button in the bottom-right corner.
        </p>
      </DialogContent>
    </Dialog>
  );
}

export default OnboardingGuide;
