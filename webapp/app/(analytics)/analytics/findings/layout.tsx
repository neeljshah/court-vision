import type { ReactNode } from "react";
import { FindingsBackLink } from "@/components/analytics/findings/FindingsBackLink";

export default function FindingsLayout({ children }: { children: ReactNode }) {
  // The site path above the page already links to the index; this link is for the end of the page.
  return <>{children}<FindingsBackLink /></>;
}
