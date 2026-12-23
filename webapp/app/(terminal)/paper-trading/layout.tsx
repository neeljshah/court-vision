// Server layout: the page is a client component, so the title lives here.
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/paper-trading/", { title: "Paper record",
  description: "Paper fills from four ledger nights to 2026-10-08, with settlement and CLV status. Later fills are not listed. Paper units only; not a verdict on the model.",
});

export default function PaperTradingLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
