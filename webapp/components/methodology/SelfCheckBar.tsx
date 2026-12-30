// SelfCheckBar -- how many of my analysis scripts test their own saved result, as one bar. Counts come
// from check_all.py's committed report (loadChecks, which stops the build on a failed row).
import type { Checks } from "@/components/desk/deskExtras.server";

export function SelfCheckBar({ checks }: { checks: Checks }) {
  const parts = [
    { n: checks.pass, text: "passed their own check", bar: "bg-muted-foreground" },
    { n: checks.noCheck, text: "have no check of their own", bar: "border border-dashed border-muted-foreground" },
  ];
  return (
    <figure className="m-0 border border-border bg-card p-4" data-testid="self-check-bar">
      <p className="m-0 text-base font-semibold text-foreground">
        {checks.pass} of {checks.total} analysis scripts passed a check of their own saved result
      </p>
      <div aria-hidden="true" className="mt-3 flex h-6 gap-1">
        {parts.map((p) => <span key={p.text} className={p.bar} style={{ width: `${((100 * p.n) / checks.total).toFixed(1)}%` }} />)}
      </div>
      <ul className="m-0 mt-3 grid list-none gap-1 p-0 text-sm text-muted-foreground">
        {parts.map((p) => (
          <li key={p.text} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 ${p.bar}`} />
            <span><b className="font-data text-foreground">{p.n}</b> {p.text}</span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Report of {checks.asOf}. A pass says that the script&apos;s test of its saved result succeeded. It does not say
        that a forecast is good.
      </figcaption>
    </figure>
  );
}
