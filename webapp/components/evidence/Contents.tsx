// Contents.tsx -- "On this page": links to the sections of a long evidence page. Server component.
export type ContentsItem = { id: string; label: string };

export function Contents({ items }: { items: ContentsItem[] }) {
  return (
    <nav aria-label="On this page" className="border border-border bg-card px-3 py-2">
      <p className="microlabel m-0">on this page</p>
      <ul className="m-0 mt-1 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
        {items.map((s) => (
          <li key={s.id}><a href={`#${s.id}`} className="inline-block py-1 text-foreground underline underline-offset-2">{s.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
