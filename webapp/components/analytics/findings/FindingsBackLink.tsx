"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A consistent return route for readers who land on a finding directly; nothing on the index itself. */
export function FindingsBackLink() {
  if (/\/analytics\/findings\/?$/.test(usePathname() ?? "")) return null;
  return (
    <p style={{ maxWidth: 1120, margin: "0 auto", padding: "16px 24px 0", fontSize: 14, fontWeight: 600 }}>
      <Link href="/analytics/findings/">Findings</Link>
    </p>
  );
}

export default FindingsBackLink;
