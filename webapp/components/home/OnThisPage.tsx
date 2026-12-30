// OnThisPage -- the short contents list near the top of a long page.
export type Stop = { href: `#${string}`; label: string };

export function OnThisPage({ stops }: { stops: Stop[] }) {
  return (
    <nav aria-label="On this page" className="border-y border-border py-1 text-sm">
      <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
        {stops.map((s) => (
          <li key={s.href}>
            <a href={s.href} className="inline-flex min-h-[44px] items-center text-foreground underline underline-offset-2 sm:min-h-[36px]">{s.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
