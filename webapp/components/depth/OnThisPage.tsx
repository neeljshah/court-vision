// OnThisPage.tsx -- the short contents list near the top of a long terminal page.
// Import it by path (not through ./index) so server pages stay server-only.

export function OnThisPage({ links }: { links: ReadonlyArray<readonly [id: string, label: string]> }) {
  return (
    <nav aria-label="On this page" className="border border-border bg-card px-3 py-2 text-xs">
      <span className="text-muted-foreground">On this page:</span>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
        {links.map(([id, label]) => (
          <li key={id}><a href={`#${id}`} className="inline-flex min-h-6 items-center underline">{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
