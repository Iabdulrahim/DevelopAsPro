/**
 * Shared building blocks for the Arabic prompts.
 * The student's own text is inserted exactly as saved (never translated).
 */
import { chosenProblemText } from "@/lib/course";
import { val, type FieldKey, type ProjectData } from "@/lib/project-data";
import { getPlan, renderPlan, type PlanLabels } from "@/lib/project-plan";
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

const PLAN_LABELS: PlanLabels = {
  title: "خطة المشروع",
  project: "المشروع",
  projectName: "اسم المشروع",
  projectPurpose: "هدف المشروع",
  targetUser: "المستخدم المستهدف",
  mainFeatures: "الخصائص الرئيسية",
  pages: "صفحات التطبيق",
  page: (n) => `الصفحة ${n}`,
  pageName: "الاسم",
  pagePurpose: "الغرض",
  pageFeatures: "الخصائص في هذه الصفحة",
  pageInformation: "أهم المعلومات المعروضة",
  dataNeeded: "البيانات المطلوبة",
  database: "خطة قاعدة البيانات",
  table: (n) => `الجدول ${n}`,
  tableName: "اسم الجدول",
  tablePurpose: "الغرض",
  tableFields: "أهم الحقول",
  api: "خطة الـ API",
  endpoint: (n) => `المسار ${n}`,
  method: "Method",
  route: "Route",
  apiPurpose: "الغرض",
  input: "المدخلات",
  output: "المخرجات",
  developmentPlan: "خطة التطوير",
  scopeRules: "قواعد النطاق",
  mustComplete: "يجب إنجازه",
  optional: "اختياري",
  doNotAdd: "لا يُضاف إلا إذا بقي وقت إضافي",
  none: "(لا يوجد)",
};

/** خطة المشروع النهائية كنص مقروء (الخطة المنظّمة أولًا، ثم النص الملصوق بالصيغة القديمة). */
export function planText(d: ProjectData): string {
  const plan = getPlan(d);
  return plan ? renderPlan(plan, PLAN_LABELS) : v(d, "projectPlan");
}
