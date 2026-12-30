// RecorderMissing.tsx -- why a desk page has no live quote recorder numbers for its night,
// and where the newest published receipt is. Server component.

import { LIVE_SHADOW_DIR, newestRecorderNight, receiptHref } from "./deskExtras.server";

export function RecorderMissing({ night, what }: { night: string | null | undefined; what: string }) {
  const newest = newestRecorderNight();
  const href = newest ? receiptHref(`${LIVE_SHADOW_DIR}/${newest}.json`) : null;
  return (
    <p className="px-3 py-2 text-xs" data-testid="recorder-missing">
      The live quote recorder left no receipt for {night ?? "this export's night"}, so there are no {what} to show.{" "}
      {href ? <>The newest published receipt is from <a className="underline" href={href}>{newest}</a>.</> : null}
    </p>
  );
}
