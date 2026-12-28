import type { LabDataset, LabField } from "./labTypes";
import type { BrierPhaseCoverage } from "./brierPhaseCoverage";
import type { TennisSurfaceFoldGroup } from "./tennisSurfaceFolds";
import type { NbaFormCoverage } from "./nbaFormCoverage";
import type { RimSeason } from "./researchNbaRim";

export type ResearchReference = { title: string; url: string };
export type ResearchSource = { id: string; asOf: string; fields?: string[]; rowWindows?: Record<string, string[]> };
export type ResearchField = LabField & { sourceId?: string };
export type ResearchOperandBinding = { operand: string; sourcePath: string; valueKey: string; label: string };
export type ResearchOperandValue = number | string | null;
export type ResearchPopulationDefinition = {
  status: "unpublished";
  reason: string;
  /** Preserve a group filter on a source-ordered table without enabling pooled comparisons. */
  tableGroupLabel?: string;
};
export type ResearchRow = LabDataset["rows"][number] & {
  lineup?: { selection: string; sign: string };
  sourcePaths?: string[];
  href?: string;
  bindingValues?: Record<string, ResearchOperandValue>;
  windows?: Record<string, string>;
};
export type ResearchAnalysis = Omit<LabDataset, "rows" | "fields"> & {
  fields: ResearchField[];
  rows: ResearchRow[];
  populationDefinition?: ResearchPopulationDefinition;
  question?: string;
  method?: string;
  formula: string;
  interpretation: string;
  references: ResearchReference[];
  sources?: ResearchSource[];
  bindings?: ResearchOperandBinding[];
  phaseCoverage?: BrierPhaseCoverage[];
  surfaceFolds?: TennisSurfaceFoldGroup[];
  formCoverage?: NbaFormCoverage;
  rimSeasons?: RimSeason[];
  minuteSummary?: { coverage: string; weightedGap: number | null };
  asOf?: string;
  novelty: "Derived analysis" | "Experimental formulation";
};
