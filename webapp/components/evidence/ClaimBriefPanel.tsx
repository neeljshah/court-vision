// ClaimBriefPanel.tsx -- the first box of a claim page: the number with its sample and interval,
// the file it is read from, and "check it yourself", the commands that print the same number.
// Everything comes from lib/claimBrief.server; nothing is typed here. Server component.
import { Panel, PanelHead } from "@/components/ui/terminal";
import { ReproduceBlock } from "@/components/showcase/ReproduceBlock";
import type { ClaimBrief } from "@/lib/claimBrief.server";
import { blobUrl } from "./kit";

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-4 py-2 sm:grid-cols-[9rem_1fr]">
      <dt className="text-sm text-muted-foreground">{name}</dt>
      <dd className="m-0 min-w-0 break-words text-sm leading-relaxed text-foreground">{children}</dd>
    </div>
  );
}

export function ClaimBriefPanel({ brief }: { brief: ClaimBrief }) {
  const { number } = brief;
  return (
    <Panel>
      <PanelHead title="the number and where it comes from" />
      <dl className="m-0 divide-y divide-border px-4 py-2" data-testid="claim-brief">
        {number ? (
          <>
            <Row name="Number">
              <strong className="block font-data text-lg font-semibold tabular-nums">{number.number}</strong>
              {number.of}
            </Row>
            <Row name="Sample">{number.sample}</Row>
            <Row name="95% interval">{number.interval}</Row>
          </>
        ) : (
          <Row name="Number">{brief.noNumber}</Row>
        )}
        {brief.limit && <Row name="Limit">{brief.limit}</Row>}
        <Row name="File">
          <a href={blobUrl(brief.file)} className="break-all underline underline-offset-2">{brief.file}</a>
        </Row>
      </dl>
      <div className="border-t border-border p-4" data-testid="check-yourself">
        <h2 className="text-sm font-semibold text-foreground">Check it yourself</h2>
        {brief.commands ? (
          <>
            <p className="mb-3 mt-1 text-sm leading-relaxed text-muted-foreground">
              In a clone of the public repository, with Python 3.10 or later. Expected: <span className="break-words font-data text-foreground">{brief.expect}</span>.
            </p>
            <ReproduceBlock
              command={brief.commands}
              title="run from the repository folder"
              note={brief.commands.includes("--check")
                ? "The first command prints the fields the number is made of. The second runs the script's own small check, on the saved result or on a made-up case, and may need numpy, pandas and matplotlib. Neither recomputes the result from raw data."
                : undefined}
            />
          </>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Nothing in the public repository recomputes this. You can read the file above, and ask me for read access to the private code.
          </p>
        )}
      </div>
    </Panel>
  );
}
