/**
 * Shared building blocks for the Arabic prompts.
 * The student's own text is inserted exactly as saved (never translated).
 */
import { chosenProblemText } from "@/lib/course";
import { val, type FieldKey, type ProjectData } from "@/lib/project-data";
import { ar as messages } from "@/messages/ar";

export { tidy } from "../shared";

export const MISSING = "(لم يُحفظ بعد — أكمل الخطوة السابقة أولًا)";

/** A saved value, or a clear placeholder so students notice missing context. */
export function v(d: ProjectData, key: FieldKey): string {
  return val(d, key) || MISSING;
}

/** Final banking problem (after discussion), falling back to the original choice. */
export function bankingProblem(d: ProjectData): string {
  return val(d, "bankingProblem") || chosenProblemText(d, messages) || MISSING;
}

export function projectName(d: ProjectData): string {
  return val(d, "projectName") || messages.presentation.defaultProjectName;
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
  return `اسم المشروع:
${projectName(d)}

المشكلة:
${bankingProblem(d)}

المستخدم المستهدف:
${v(d, "targetUser")}

الحل:
${v(d, "solution")}

الخصائص الرئيسية:
${numberedFeatures(d)}

لماذا هو مفيد:
${v(d, "whyUseful")}`;
}

/** Design option values are stored in English; show them in Arabic inside Arabic prompts. */
export function designLabel(group: "designStyles" | "themes" | "cardStyles", value: string): string {
  return messages.course[group][value] ?? value;
}
