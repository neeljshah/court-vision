import type { Metadata } from "next";
import { PitchSequencing } from "@/components/analytics/pitch-sequencing/PitchSequencing";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadPitchSequencing } from "@/lib/analytics/pitchSequencing.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, pct } from "@/components/charts/answerMath";
import { pitchCell } from "@/lib/analytics/pitchSequencing";
import { pitchName } from "@/components/analytics/pitchLabels";
import "./pitch-sequencing.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/pitch-sequencing/", {
  title: "Pitch sequencing",
  description: "After one type of pitch, how often each type came next in the 2025 MLB season, for every count and by who was ahead.",
});

export default function PitchSequencingPage() {
  const data = loadPitchSequencing();
  const all = data.classes.find((item) => item.id === "all");
  const cells = all ? data.pitchTypes.map((_, row) => data.pitchTypes.map((__, column) => pitchCell(data, all, row, column))) : [];
  const repeats = cells.filter((row, index) => row[index]?.probability != null && row.every((item) => (item?.probability ?? 0) <= row[index]!.probability!)).length;
  const first = cells[0]?.[0];
  return <div className="ps-page"><p className="ps-kicker">MLB / Pitch order</p><h1>After one pitch, which pitch comes next?</h1>
    {first?.probability != null ? <PageAnswer
      question="Do pitchers tend to throw the same pitch twice in a row?"
      answer={<>Often. For {repeats} of the {data.pitchTypes.length} pitch types shown, the same type again was the most common next pitch. After a {pitchName(first.from).toLowerCase()}, another followed {pct(first.probability)} of the time.</>}
      sample={<>{count(all?.transitionsInClass)} pairs of consecutive pitches from the 2025 MLB season; {count(first.count)} of {count(first.denominator)} for that example. No interval is published.</>}
      notShown={<>Whether a repeat is a choice or just a favourite pitch: pitchers who rely on one type repeat it more. This does not forecast the next pitch.</>}
    /> : null}
    <p className="ps-intro">After one type of pitch, how often does each type come next? Each cell answers that for two consecutive pitches in the same plate appearance, using 2025 MLB Statcast data ({count(all?.transitionsInClass)} pitch pairs). Pitch types are Statcast's automatic labels. This describes what pitchers threw; it does not predict the next pitch.</p><InspectorReadingTrail id="pitch-sequencing" /><PitchSequencing data={data} /></div>;
}
