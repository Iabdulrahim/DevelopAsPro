/**
 * Shared building blocks for every generated prompt.
 * All prompt text lives in lib/prompts/* — never inside UI components.
 */
import { chosenProblemText } from "@/lib/course";
import { en as messages } from "@/messages/en";
import { val, type FieldKey, type ProjectData } from "@/lib/project-data";
import { getPlan, renderPlan, type PlanLabels } from "@/lib/project-plan";

export const MISSING = "(not saved yet — complete the earlier step first)";

/** A saved value, or a clear placeholder so students notice missing context. */
export function v(d: ProjectData, key: FieldKey): string {
  return val(d, key) || MISSING;
}

/** Final banking problem (after discussion), falling back to the original choice. */
export function bankingProblem(d: ProjectData): string {
  return val(d, "bankingProblem") || chosenProblemText(d, messages) || MISSING;
}

export function projectName(d: ProjectData): string {
  return val(d, "projectName") || "My Banking Project";
}

export function features(d: ProjectData): [string, string, string] {
  return [v(d, "feature1"), v(d, "feature2"), v(d, "feature3")];
}

export function numberedFeatures(d: ProjectData): string {
  return features(d)
    .map((f, i) => `${i + 1}. ${f}`)
    .join("\n");
}

/** Compact project context block reused by Session 2–3 prompts. */
export function projectContext(d: ProjectData): string {
  return `Project Name:
${projectName(d)}

Problem:
${bankingProblem(d)}

Target User:
${v(d, "targetUser")}

Solution:
${v(d, "solution")}

Main Features:
${numberedFeatures(d)}

Why It Is Useful:
${v(d, "whyUseful")}`;
}

const PLAN_LABELS: PlanLabels = {
  title: "PROJECT PLAN",
  project: "Project",
  projectName: "Project Name",
  projectPurpose: "Project Purpose",
  targetUser: "Target User",
  mainFeatures: "Main Features",
  pages: "Application Pages",
  page: (n) => `Page ${n}`,
  pageName: "Name",
  pagePurpose: "Purpose",
  pageFeatures: "Features on this page",
  pageInformation: "Important information shown",
  dataNeeded: "Data Needed",
  database: "Database Plan",
  table: (n) => `Table ${n}`,
  tableName: "Table Name",
  tablePurpose: "Purpose",
  tableFields: "Important Fields",
  api: "API Plan",
  endpoint: (n) => `Endpoint ${n}`,
  method: "Method",
  route: "Route",
  apiPurpose: "Purpose",
  input: "Input",
  output: "Output",
  developmentPlan: "Development Plan",
  scopeRules: "Scope Rules",
  mustComplete: "MUST complete",
  optional: "OPTIONAL",
  doNotAdd: "Do NOT add unless extra time remains",
  none: "(none)",
};

/** The saved Final Project Plan as readable text (structured plan first, older pasted text as fallback). */
export function planText(d: ProjectData): string {
  const plan = getPlan(d);
  return plan ? renderPlan(plan, PLAN_LABELS) : v(d, "projectPlan");
}

export { tidy } from "../shared";
