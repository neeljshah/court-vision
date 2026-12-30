import type { Metadata } from "next";
import Link from "next/link";
import MeasurementLab from "@/components/analytics/lab/MeasurementLab";
import { LabCatalog } from "@/components/analytics/lab/LabCatalog";
import { labCatalog } from "@/lib/analytics/measurementRanges";
import { getLabData } from "@/lib/analytics/labData";
import "../workspace.css";
import "./lab.css";
import { pageMeta } from "@/lib/seo/meta";
export const metadata: Metadata = pageMeta("/analytics/lab/", { title: "Measurement lab", description: "Inspect published sports measurements with sortable rankings, scatter plots, full data tables, and source-specific context." });
export default function LabPage() {
  const data = getLabData();
  return <>
    <MeasurementLab data={data} />
    <div className="cv-workspace"><div className="cv-workspace-inner"><LabCatalog rows={labCatalog(data)} />
      <p className="ranges-note">Analyses that combine these measurements have their own list: <Link href="/analytics/research/" prefetch={false} style={{ textDecoration: "underline" }}>research analyses by sport</Link>.</p>
    </div></div>
  </>;
}
