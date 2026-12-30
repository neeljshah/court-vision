import { describe, expect, it } from "vitest";
import siteManifest from "@/public/data/showcase/site_manifest.json";
import teamStates from "@/public/data/showcase/ctx_team_states.json";
import { artifactDate, artifactUrl, describeDate, provenanceDate } from "./artifactProvenance";

describe("artifact provenance", () => {
  it("resolves the public similarity file only at its exact path", () => {
    const source = "webapp/public/data/showcase/entity_comparables.json";
    expect(artifactUrl(source, "/court-vision")).toBe("/court-vision/data/showcase/entity_comparables.json");
    expect(artifactUrl(source, "")).toBe("/data/showcase/entity_comparables.json");
    expect(artifactUrl("private/entity_comparables.json", "")).toBeNull();
    expect(artifactUrl(source + "?draft=1", "")).toBeNull();
  });

  it("resolves published artifact paths through the configured base path", () => {
    expect(artifactUrl("data/showcase/blowout_dynamics.json", "/court-vision")).toBe(
      "/court-vision/data/showcase/blowout_dynamics.json"
    );
  });

  it("links only the verified pregame memo at its pinned public revision", () => {
    const memo = "docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md";
    const url = "https://github.com/neeljshah/court-vision/blob/1bfcaf034df3b8639c6b81cd550cbaf27498a229/docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md";
    expect(artifactUrl(memo, "/court-vision")).toBe(url);
    expect(artifactUrl(memo, "")).toBe(url);
    expect(artifactUrl("docs/evidence/pregame/unpublished.md", "/court-vision")).toBeNull();
    expect(artifactUrl("private/DM_RECOMPUTE_2026-09-24.md", "")).toBeNull();
    expect(artifactUrl(`${memo}?draft=1`, "")).toBeNull();
  });

  it("links only the published forecaster manifest at its nested export path", () => {
    const manifest = "webapp/public/data/showcase/forecaster/manifest.json";
    expect(artifactUrl(manifest, "/court-vision")).toBe("/court-vision/data/showcase/forecaster/manifest.json");
    expect(artifactUrl(manifest, "")).toBe("/data/showcase/forecaster/manifest.json");
    expect(artifactUrl("private/forecaster/manifest.json", "/court-vision")).toBeNull();
    expect(artifactUrl("webapp/public/data/showcase/unpublished/manifest.json", "")).toBeNull();
    expect(artifactUrl(`${manifest}?draft=1`, "")).toBeNull();
  });

  it("does not create a link for an artifact absent from the export manifest", () => {
    expect(artifactUrl("private_measurement.json", "/court-vision")).toBeNull();
    expect(artifactUrl("webapp/public/data/showcase/atlas_private.json", "/court-vision")).toBeNull();
    expect(artifactUrl("atlas_tennis_manifest_draft.json", "/court-vision")).toBeNull();
  });

  it("formats only a valid ISO snapshot date", () => {
    expect(describeDate("Published snapshot", "snapshot")).toBe("Date not published.");
    expect(describeDate("2026-07-25T04:35:33Z", "snapshot")).toBe("Snapshot generated 2026-07-25");
  });

  it("distinguishes an as-of date from artifact generation", () => {
    expect(describeDate("2026-07-19T12:00:00Z", "source")).toBe("Source as of 2026-07-19");
    expect(provenanceDate("2026-07-19")).toBe("Source as of 2026-07-19");
    expect(describeDate("2026-02-30", "source")).toBe("Date not published.");
    expect(describeDate({ start: "2024-01-01", end: "2024-12-31" }, "source")).toBe("Date not published.");
  });

  it("formats an explicit published observation window", () => {
    expect(describeDate({ start: "2024-01-01", end: "2024-12-31" }, "window")).toBe(
      "Observation window 2024-01-01 to 2024-12-31"
    );
  });

  it("uses original artifact fields before ambiguous manifest stamps", () => {
    expect(artifactDate({ generated_at: "2026-07-23" }, "2026-07-23")).toEqual({ asOf: "2026-07-23", dateKind: "snapshot" });
    expect(artifactDate({ as_of: "2026-07-19", generated_at: "2026-07-23" }, "2026-07-23")).toEqual({ asOf: "2026-07-19", dateKind: "source" });
    expect(artifactDate({ as_of: "2025-26 regular season" }, "2026-07-23")).toEqual({ asOf: "2025-26 regular season", dateKind: "window" });
    const fallback = artifactDate({}, "2026-07-23");
    expect(describeDate(fallback.asOf, fallback.dateKind)).toBe("Published date 2026-07-23");
  });

  it("never turns a manifest as_of stamp into an observation window", () => {
    const artifact = siteManifest.modules.find(item => item.id === "bookmaker_accuracy");
    expect(describeDate(artifact?.as_of, "window")).toBe("Date not published.");
  });

  it("classifies the published team states timestamp as a source date", () => {
    const publishedModule = siteManifest.modules.find(item => item.id === "ctx_team_states");
    expect(publishedModule?.as_of).toBe(teamStates.as_of);
    expect(teamStates.as_of).toBe("2026-05-21 16:05:11");
    expect(artifactDate(teamStates, publishedModule?.as_of)).toEqual({ asOf: teamStates.as_of, dateKind: "source" });
    expect(describeDate(teamStates.as_of, "source")).toBe("Source as of 2026-05-21");
    expect(describeDate(teamStates.as_of, "window")).toBe("Date not published.");
    expect(describeDate("2026-02-30 16:05:11", "source")).toBe("Date not published.");
  });
});

it("shows a document's month as its date", () => {
  expect(describeDate("December 2026", "source")).toBe("Source as of December 2026");
  expect(describeDate("Winter 2026", "source")).toBe("Date not published.");
});

it("keeps a labelled season window and still rejects placeholders", () => {
  expect(describeDate("2025-26 regular season (through 2026-04-12)", "window")).toBe("Observation window 2025-26 regular season (through 2026-04-12)");
  expect(describeDate("Published snapshot", "window")).toBe("Date not published.");
  expect(describeDate("unknown", "window")).toBe("Date not published.");
});
