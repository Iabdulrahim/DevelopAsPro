/**
 * The shape of a student's saved project (student_projects.project_data JSONB).
 * Every key a step may write is declared here with its type and length cap.
 * Pure module — safe to import from client components.
 */
import type { PresentationContent } from "./presentation/types";
import { coercePlan, type ProjectPlan } from "./project-plan";

type TextSpec = { type: "text"; max: number };
type ListSpec = { type: "list" };
type JsonSpec = { type: "json" };
/** The canonical Final Project Plan object (lib/project-plan.ts). */
type PlanSpec = { type: "plan" };
type Spec = TextSpec | ListSpec | JsonSpec | PlanSpec;

const text = (max: number): TextSpec => ({ type: "text", max });
const list: ListSpec = { type: "list" };

export const FIELD_SPECS = {
  // Session 1
  problemChoice: text(60),
  customProblem: text(600),
  bankingProblem: text(2000),
  targetUser: text(1000),
  solution: text(2000),
  feature1: text(800),
  feature2: text(800),
  feature3: text(800),
  whyUseful: text(1500),
  projectName: text(80),
  structuredPlan: { type: "plan" } as PlanSpec, // step 2.2 — the plan imported from ChatGPT's JSON and edited in the form
  projectPlan: text(30000), // older pasted-text plan; still read when no structuredPlan exists
  planPages: text(5000), // planPages/planData/planTables/planApis: older optional summaries (read-only fallbacks)
  planData: text(5000),
  planTables: text(5000),
  planApis: text(5000),
  designStyle: text(40),
  designStyleCustom: text(300),
  designTheme: text(40),
  designColors: text(200),
  designCardStyle: text(40),
  designDashboardPriority: text(600),
  designSpecialRequest: text(600),
  uiSpec: text(30000),
  frontendChecklist: list,
  // Session 2
  backendNotes: text(5000),
  backendPlan: text(30000),
  backendBuildChecklist: list,
  firstFeature: text(1),
  firstFeatureChecklist: list,
  session2Checklist: list,
  // Session 3
  selfTest: list,
  selfTestNotes: text(2000),
  peerBug: text(300),
  peerConfusing: text(300),
  peerImprovement: text(300),
  fixChecklist: list,
  finalImprovement: text(800),
  finalImprovementStatus: text(20),
  deployChecklist: list,
  vercelUrl: text(300),
  launchChecklist: list,
  // Session 4
  presStudentName: text(80),
  presProjectName: text(80),
  presTagline: text(140),
  presStyle: text(40),
  presHighlight: text(1),
  presTechLevel: text(40),
  presContent: { type: "json" } as JsonSpec,
  presContentLang: text(2), // language the edited slide content was written in
  practiceChecklist: list,
  // Written by the server only (not by step forms)
  presentationGeneratedAt: text(40),
} satisfies Record<string, Spec>;

type Specs = typeof FIELD_SPECS;
export type FieldKey = keyof Specs;

type ValueOf<S> = S extends ListSpec
  ? string[]
  : S extends JsonSpec
    ? PresentationContent
    : S extends PlanSpec
      ? ProjectPlan
      : string;

export type ProjectData = { [K in FieldKey]?: ValueOf<Specs[K]> };

const MAX_LIST_ITEMS = 50;

/**
 * Keep only the keys a step is allowed to write, coerce types and cap lengths.
 * Unknown keys and wrong types are dropped silently.
 */
export function sanitizePatch(
  allowed: readonly FieldKey[],
  input: Record<string, unknown>,
  sanitizeJson: (value: unknown) => PresentationContent | null,
): ProjectData {
  const out: Record<string, unknown> = {};
  for (const key of allowed) {
    if (!(key in input)) continue;
    const spec: Spec = FIELD_SPECS[key];
    const value = input[key];
    if (spec.type === "text") {
      if (typeof value === "string") out[key] = value.slice(0, spec.max);
    } else if (spec.type === "list") {
      if (Array.isArray(value))
        out[key] = value
          .filter((v): v is string => typeof v === "string")
          .slice(0, MAX_LIST_ITEMS)
          .map((v) => v.slice(0, 60));
    } else if (spec.type === "plan") {
      const plan = coercePlan(value);
      if (plan) out[key] = plan;
    } else {
      const json = sanitizeJson(value);
      if (json || value === null) out[key] = json;
    }
  }
  return out as ProjectData;
}

/** Trimmed string value or "" */
export function val(data: ProjectData, key: FieldKey): string {
  const v = data[key];
  return typeof v === "string" ? v.trim() : "";
}

export function listVal(data: ProjectData, key: FieldKey): string[] {
  const v = data[key];
  return Array.isArray(v) ? v : [];
}
