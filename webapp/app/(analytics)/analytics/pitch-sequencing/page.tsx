import type { Metadata } from "next";
import { PitchSequencing } from "@/components/analytics/pitch-sequencing/PitchSequencing";
import { RepeatPictures, type RepeatExcess } from "@/components/analytics/pitch-sequencing/RepeatPictures";
import { FigureBand, PageContents, points } from "@/components/analytics/novel/RowPlot";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { snapshot } from "@/lib/analytics/labHelpers";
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
  const excess = snapshot<RepeatExcess>("novel_pitch_repeat_excess");
  const overall = excess.panels.overall.cells[0];
  const first = cells[0]?.[0];
  return <div className="ps-page"><p className="ps-kicker">MLB / Pitch order</p><h1>After one pitch, which pitch comes next?</h1>
    {first?.probability != null ? <FigureBand items={[
      { value: `${repeats} of ${data.pitchTypes.length}`, text: "pitch types were followed most often by the same type again", sample: `${count(all?.transitionsInClass)} pairs of pitches, 2025 MLB season`, date: data.asOf, share: repeats / data.pitchTypes.length },
      { value: pct(first.probability), text: `of the time, a ${pitchName(first.from).toLowerCase()} was followed by another`, sample: `${count(first.count)} of ${count(first.denominator)} pairs, no interval`, date: data.asOf, share: first.probability },
      { value: points(overall.excess), text: "more repeats than each pitcher's own mix of pitches would give by chance", sample: `${count(overall.n_pairs)} pairs, 95% interval ${(overall.ci95[0] * 100).toFixed(1)} to ${(overall.ci95[1] * 100).toFixed(1)}`, date: excess.as_of },
    ]} /> : null}
    {first?.probability != null ? <PageAnswer
      question="Do pitchers tend to throw the same pitch twice in a row?"
      answer={<>Often. For {repeats} of the {data.pitchTypes.length} pitch types shown, the same type again was the most common next pitch. After a {pitchName(first.from).toLowerCase()}, another followed {pct(first.probability)} of the time. Most of that comes from each pitcher's own favourites: his usual mix alone would give {pct(overall.expected_repeat_rate)} repeats over all types, and the record shows {pct(overall.repeat_rate)}.</>}
      sample={<>{count(all?.transitionsInClass)} pairs of consecutive pitches from the 2025 MLB season; {count(first.count)} of {count(first.denominator)} for that example, with no interval published. The comparison with each pitcher's own mix uses {count(overall.n_pairs)} pairs; the difference has a 95% interval of {(overall.ci95[0] * 100).toFixed(1)} to {(overall.ci95[1] * 100).toFixed(1)} points.</>}
      notShown={<>Whether a pitcher repeats on purpose. The batter, the score and the last result are not allowed for. This does not forecast the next pitch.</>}
    /> : null}
    <p className="ps-intro">After one type of pitch, how often does each type come next? Each cell answers that for two consecutive pitches in the same plate appearance, using 2025 MLB Statcast data ({count(all?.transitionsInClass)} pitch pairs). Pitch types are Statcast's automatic labels. This describes what pitchers threw; it does not predict the next pitch.</p>
    <PageContents items={[["repeats", "Which pitches repeat"], ["own-mix", "More than a favourite pitch?"], ["changes", "When the pitch changes"], ["every-pair", "Every pair of pitches"]]} />
    <RepeatPictures data={data} excess={excess} />
    <InspectorReadingTrail id="pitch-sequencing" />
    <div id="every-pair"><PitchSequencing data={data} /></div>
  </div>;
}
