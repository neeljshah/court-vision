// HomeTour -- three pages to open first, each with what the reader will see there.
// Counts come from the published files (homeData.server.ts).
import Link from "next/link";
import { basePath } from "@/lib/seo/meta";
import { tourCounts } from "./homeData.server";

const A = "inline-flex min-h-[44px] items-center font-semibold text-foreground underline underline-offset-2";
const n = (v: number) => v.toLocaleString("en-US");

export function HomeTour() {
  const c = tourCounts();
  return (
    <section aria-labelledby="tour-h" className="mt-10" data-testid="tour">
      <h2 id="tour-h" className="scroll-mt-20 text-lg font-semibold text-foreground">Three pages to open first</h2>
      <ol className="m-0 mt-2 grid list-none gap-3 p-0 text-sm leading-relaxed text-muted-foreground md:grid-cols-3">
        <li className="border border-border bg-card p-3">
          {/* A plain HTML page in public/, outside the router. */}
          <a href={`${basePath()}/soccer-tracking/`} className={A}>1. Football tracking</a>
          <p className="m-0">
            A moving pitch map, the checks it passed and failed, and a sample file with {n(c.positions)} positions
            from {n(c.seconds)} seconds of one match.
          </p>
        </li>
        <li className="border border-border bg-card p-3">
          <Link href="/receipts/" className={A}>2. Scored comparisons</Link>
          <p className="m-0">
            {n(c.receipts)} rows that compare a model with a market price, each with its sample size and
            interval. Losses are included.
          </p>
        </li>
        <li className="border border-border bg-card p-3">
          <Link href="/graveyard/" className={A}>3. Rejected ideas</Link>
          <p className="m-0">
            The record of {n(c.tests)} idea tests, with the ones that failed and the ones that had no data.
          </p>
        </li>
      </ol>
    </section>
  );
}
