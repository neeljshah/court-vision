// ByRole -- after the five stops: where to go next, by what the reader hires for or works on.
import Link from "next/link";
import { githubDoc } from "@/components/shell/nav";
import { basePath } from "@/lib/seo/meta";

const A = "text-foreground underline underline-offset-2";
type Item = { label: string; why: string; href: string; kind: "route" | "page" | "doc" };
const ROLES: { role: string; items: Item[] }[] = [
  { role: "Data science and forecasting", items: [
    { kind: "route", href: "/methodology/", label: "Methodology", why: "each rule, and what it caught in my own work" },
    { kind: "route", href: "/how-it-works/", label: "How it works", why: "the chain, with one forecast checked group by group" },
  ] },
  { role: "Quant research", items: [
    { kind: "route", href: "/receipts/", label: "Scored comparisons", why: "every row against a market price, losses included" },
    { kind: "route", href: "/graveyard/", label: "Rejected ideas", why: "what I tested and did not use" },
  ] },
  { role: "Machine learning and computer vision", items: [
    { kind: "page", href: "/soccer-tracking/details/", label: "Football tracking in depth", why: "every check, with its sample and its limit" },
    { kind: "page", href: "/tracking/basketball/", label: "Basketball tracking", why: "the second sport, with the checks that failed" },
  ] },
  { role: "Analytics engineering", items: [
    { kind: "route", href: "/evidence/", label: "Evidence", why: "which file stands behind each claim" },
    { kind: "doc", href: "REPRODUCE.md", label: "Commands to re-run", why: "what a public clone can recompute" },
  ] },
];

function Go({ i }: { i: Item }) {
  if (i.kind === "route") return <Link href={i.href} className={A}>{i.label}</Link>;
  // Tracking pages are static HTML in public/, outside the router.
  return <a href={i.kind === "doc" ? githubDoc(i.href) : `${basePath()}${i.href}`} className={A}>{i.label}</a>;
}

export function ByRole() {
  return (
    <section aria-labelledby="role-h" className="border-t border-border pt-5" data-testid="by-role">
      <h2 id="role-h" className="text-lg font-semibold text-foreground">Ten more minutes, by what you work on</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {ROLES.map((r) => (
          <div key={r.role} className="border border-border bg-card p-3 text-sm leading-relaxed text-muted-foreground">
            <h3 className="m-0 text-base font-semibold text-foreground">{r.role}</h3>
            <ul className="m-0 mt-1 grid list-none gap-1 p-0">
              {r.items.map((i) => <li key={i.href}><Go i={i} />: {i.why}.</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
