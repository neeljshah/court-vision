// FigureWithSource.tsx -- a claim-page figure: a basePath-prefixed image with an
// honest source caption and (optionally) a receipt chip. Thin, server-renderable,
// tokens only. Images resolve to the staged public tree (img/showcase/<base>) that
// evidence.server produces, so no C:/Users path can ever render.

import { inline } from "./inline";
import { FIGURE_NOTES } from "./figureNotes";
import { ReceiptChip, type ReceiptChipProps } from "@/components/showcase/ReceiptChip";

// Static-export basePath landmine (same as Nav.tsx / lib/fetchHonest.ts): asset
// URLs must carry the /court-vision prefix at build time.
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function FigureWithSource({
  src,
  alt,
  size,
  caption,
  chip,
}: {
  /** Repo-relative staged path, e.g. "img/showcase/pitch_sequencing.png". */
  src: string;
  alt: string;
  /** The picture's own width and height in pixels, so the page does not jump while it loads. */
  size?: { width: number; height: number };
  caption?: string;
  chip?: ReceiptChipProps;
}) {
  const href = `${BASE_PATH}/${src}`;
  const note = FIGURE_NOTES[src.split("/").pop() ?? ""];
  return (
    <figure className="m-0 border border-border bg-card">
      {/* ponytail: plain <img>, not next/image -- static export has no image
          optimizer, and the raw asset is exactly what ships. */}
      {/* The saved pictures have white paper: a white card in both themes, so none glares in the dark one. */}
      <a href={href} aria-label={`Open the picture at full size: ${alt}`} className="block bg-white p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={href}
          alt={alt}
          width={size?.width}
          height={size?.height}
          loading="lazy"
          className="block h-auto w-full max-w-full"
        />
      </a>
      <figcaption className="border-t border-border px-3 py-2 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
        {note && <p className="m-0 max-w-[72ch] text-sm text-foreground" data-role="axes">{note}</p>}
        <p className="m-0 mt-1">
          {caption ? <>{inline(caption)} </> : null}
          <a href={href} className="underline underline-offset-2">Open the picture at full size</a>
          {chip && <ReceiptChip {...chip} />}
        </p>
      </figcaption>
    </figure>
  );
}
