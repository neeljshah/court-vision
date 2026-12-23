import type { Metadata } from "next";
import { PitchSequencing } from "@/components/analytics/pitch-sequencing/PitchSequencing";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadPitchSequencing } from "@/lib/analytics/pitchSequencing.server";
import "./pitch-sequencing.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/pitch-sequencing/", {
  title: "Pitch sequencing",
  description: "Published conditional next-pitch matrices by count class.",
});

export default function PitchSequencingPage() {
  const data = loadPitchSequencing();
  return <div className="ps-page"><p className="ps-kicker">MLB / Descriptive sequencing</p><h1>Published pitch transitions by count class.</h1><p className="ps-intro">After one type of pitch, how often does each type come next? Each cell answers that for two consecutive pitches in the same plate appearance, using 2025 MLB Statcast data (512,289 pitch pairs). Pitch types are Statcast's automatic labels. This describes what pitchers threw; it does not predict the next pitch.</p><InspectorReadingTrail id="pitch-sequencing" /><PitchSequencing data={data} /></div>;
}
