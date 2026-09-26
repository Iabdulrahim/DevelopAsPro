/**
 * Shared building blocks for every generated prompt.
 * All prompt text lives in lib/prompts/* — never inside UI components.
 */
import { chosenProblemText } from "@/lib/course";
import { en as messages } from "@/messages/en";
import { val, type FieldKey, type ProjectData } from "@/lib/project-data";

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

export { tidy } from "../shared";
