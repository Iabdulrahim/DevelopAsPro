/**
 * Shared building blocks for the Arabic ABP prompts (lib/prompts/ar/abp1…abp5.ts).
 * Same exports and output structure as lib/prompts/en/abp-common.ts — only the human language changes.
 * All prompt text lives in lib/prompts/* — never inside UI components.
 * Student text is inserted exactly as saved (never translated); option ids are shown with their Arabic names.
 */
import { buildBlueprint, renderBlueprintMarkdown, type BlueprintLabels } from "@/lib/abp/blueprint";
import { abpText, appFeatures, getIdea, getLayouts, getPages, getSchema, getTheme, getApiPlan, type AbpData } from "@/lib/abp/data";
import { packageDesignPath } from "@/lib/abp/blueprint";
import { pageRoutes } from "@/lib/abp/routes";
import { primaryKeyOf, relationLines, schemaToSql } from "@/lib/abp/database";
import { CUSTOM_IDEA, FONT_SUGGESTIONS, RADIUS_PX, isCategoryId } from "@/lib/abp/options";
import { abp as t } from "@/messages/abp.ar";
import { MISSING } from "./common";

export { MISSING };
export { tidy } from "../shared";

const pick = <T extends Record<string, unknown>>(table: T, id: string) => (id in table ? (table[id as keyof T] as unknown) : undefined);
const titleOf = (table: Record<string, { title: string }>, id: string) => (pick(table, id) as { title: string } | undefined)?.title ?? id;

export const layoutName = (id: string) => titleOf(t.layouts, id);
export const componentName = (id: string) => titleOf(t.components, id);

export function val(s: string | undefined): string {
  return (s ?? "").trim() || MISSING;
}

/** نقطة البداية المختارة في الخطوة 1.1 (الموضوع + الفكرة أو فكرة خاصة + المشكلة + المستخدمون). */
export function startingPoint(d: AbpData): string {
  const category = abpText(d, "ideaCategory");
  const choice = abpText(d, "ideaChoice");
  const idea =
    choice === CUSTOM_IDEA
      ? abpText(d, "ideaCustom")
      : choice
        ? `${titleOf(t.ideas as Record<string, { title: string }>, choice)} — ${(pick(t.ideas, choice) as { description: string } | undefined)?.description ?? ""}`
        : "";
  return `الموضوع: ${isCategoryId(category) ? t.categories[category].title : val(category)}
الفكرة: ${val(idea)}
المشكلة أو الحاجة: ${abpText(d, "ideaProblem") || "(لم أكتبها بعد — ساعدني في إيجادها)"}
المستخدمون المستهدفون: ${val(abpText(d, "ideaUsers"))}`;
}

export function appName(d: AbpData): string {
  return getIdea(d)?.appName || "تطبيقي";
}

export function numberedFeatures(d: AbpData): string {
  const f = appFeatures(d);
  return f.length ? f.map((x, i) => `${i + 1}. ${x}`).join("\n") : MISSING;
}

/** الفكرة المحسّنة من الخطوة 1.2. */
export function ideaContext(d: AbpData): string {
  const idea = getIdea(d);
  return `اسم التطبيق: ${val(idea?.appName)}
المشكلة: ${val(idea?.problem)}
المستخدمون المستهدفون: ${val(idea?.targetUsers)}
الحل: ${val(idea?.solution)}
الخصائص الرئيسية:
${numberedFeatures(d)}
لماذا هو مفيد: ${val(idea?.whyUseful)}`;
}

/** Suggested route for each page: the first page is "/", the others "/<name>" (same logic as English; routes are LTR ids). */
export { pageRoutes };

const bullets = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- (لا يوجد)");

/** كل الصفحات مع محتواها وتخطيطها ومكوّناتها وملف تصميمها. */
export function pagesContext(d: AbpData, opts: { routes?: boolean; designs?: boolean } = {}): string {
  const pages = getPages(d);
  if (!pages.length) return MISSING;
  const layouts = getLayouts(d);
  const routes = pageRoutes(d);
  return pages
    .map((p, i) => {
      const l = layouts[p.id];
      const lines = [
        `### الصفحة ${i + 1}: ${p.name || MISSING}`,
        opts.routes ? `المسار (Route): ${routes[i]}` : "",
        `الغرض: ${val(p.purpose)}`,
        `المحتوى المهم:\n${bullets(p.importantContent)}`,
        `الخصائص في هذه الصفحة:\n${bullets(p.features)}`,
        `ما يستطيع المستخدم فعله:\n${bullets(p.userActions)}`,
        `التخطيط (Layout): ${l?.layout ? `${layoutName(l.layout)} — ${(pick(t.layouts, l.layout) as { description: string }).description}` : "(لم يُختر بعد)"}`,
        `مكوّنات الواجهة: ${l?.components.length ? l.components.map(componentName).join("، ") : "(لم تُختر بعد)"}`,
        l?.notes ? `ملاحظات: ${l.notes}` : "",
        opts.designs ? `صورة التصميم المعتمدة: ${packageDesignPath(d, p.id) ?? "(لا يوجد تصميم معتمد — اتّبع الوصف)"}` : "",
      ];
      return lines.filter(Boolean).join("\n");
    })
    .join("\n\n");
}

/** قرارات التصميم التي اتخذها الطالب في الخطوة 1.5. */
export function themeContext(d: AbpData): string {
  const th = getTheme(d);
  if (!th) return MISSING;
  return `- الألوان: اللون الأساسي ${th.primary} (الأزرار الرئيسية والروابط والعناصر النشطة)، اللون المميِّز ${th.secondary} (الإبرازات والشارات)، الخلفية ${th.background}.
- الوضع: ${t.modes[th.mode]}.
- الخطوط: ${th.font ? `${t.fonts[th.font].title} — مثلًا ${FONT_SUGGESTIONS[th.font]}` : "(لم تُختر بعد)"}.
- الزوايا: ${th.radius ? `${t.radii[th.radius].title} (انحناء بحوالي ${RADIUS_PX[th.radius]}px للبطاقات وحقول الإدخال والأزرار)` : "(لم تُختر بعد)"}.
- الأسلوب العام: ${th.style ? `${t.styles[th.style].title} — ${t.styles[th.style].description}` : "(لم يُختر بعد)"}.`;
}

/** الجداول والحقول والعلاقات من الورشة 3. */
export function schemaContext(d: AbpData): string {
  const s = getSchema(d);
  if (!s?.tables.length) return MISSING;
  const tables = s.tables
    .map((tb) => {
      const fields = tb.fields
        .map((f) => {
          const rel = s.relations.find((r) => r.fkFieldId === f.id && r.childTableId === tb.id);
          const parent = rel && s.tables.find((x) => x.id === rel.parentTableId);
          const flags = [
            f.primaryKey ? "مفتاح أساسي (primary key)" : "",
            f.required && !f.primaryKey ? "مطلوب" : "",
            parent ? `مفتاح أجنبي (foreign key) يشير إلى ${parent.name}.${primaryKeyOf(parent)?.name ?? "id"}` : "",
          ].filter(Boolean);
          return `  - ${f.name} (${t.fieldTypes[f.type].title}${flags.length ? `، ${flags.join("، ")}` : ""})`;
        })
        .join("\n");
      return `- ${tb.name}${tb.purpose ? ` — ${tb.purpose}` : ""}\n${fields}`;
    })
    .join("\n");
  const rels = relationLines(s, "many");
  return `${tables}${rels.length ? `\n\nالعلاقات (واحد إلى متعدد / one-to-many):\n${rels.map((r) => `- ${r}`).join("\n")}` : ""}`;
}

export function schemaSql(d: AbpData): string {
  const s = getSchema(d);
  return s?.tables.length ? schemaToSql(s) : MISSING;
}

/** خطة الـ API من الورشة 4. */
export function apiContext(d: AbpData): string {
  const plan = getApiPlan(d);
  const schema = getSchema(d);
  if (!plan?.endpoints.length) return MISSING;
  return plan.endpoints
    .map((e) => {
      const table = schema?.tables.find((x) => x.id === e.tableId)?.name;
      return `- ${e.method} ${e.route} — ${val(e.purpose)}${e.feature ? `\n  الخاصية: ${e.feature}` : ""}${e.inputs ? `\n  المدخلات: ${e.inputs}` : ""}${e.outputs ? `\n  المخرجات: ${e.outputs}` : ""}${table ? `\n  الجدول: ${table}` : ""}`;
    })
    .join("\n");
}

export const STUDENT_NOTE = "أنا متعلّم في دورة ABP عمري بين 13 و16 سنة. اشرح لي الأمور ببساطة، وحافظ على مشروعي صغيرًا.";

export const BLUEPRINT_LABELS: BlueprintLabels = {
  title: (app) => `مخطّط المشروع — ${app}`,
  intro: "أنشأه App Studio (ABP — ابنِ تطبيقك الخاص) من قرارات الطالب المحفوظة. استخدمه كمرجع واحد وموثوق لكل ما يخص هذا التطبيق.",
  none: "(لا يوجد بعد)",
  sections: {
    idea: "فكرة التطبيق",
    audience: "الجمهور المستهدف",
    features: "الخصائص الرئيسية",
    pages: "الصفحات",
    layouts: "تخطيطات الواجهة",
    components: "مكوّنات الواجهة",
    theme: "الألوان والخطوط",
    designs: "مراجع تصميم الواجهة المعتمدة",
    frontend: "خطة الواجهة الأمامية (Frontend)",
    database: "جداول قاعدة البيانات والعلاقات",
    api: "تعريفات الـ API",
    implementation: "حالة التنفيذ",
    testing: "نتائج الاختبار",
    deployment: "النشر",
  },
  appName: "اسم التطبيق",
  problem: "المشكلة",
  solution: "الحل",
  whyUseful: "لماذا هو مفيد",
  page: (n, name) => `الصفحة ${n}: ${name}`,
  purpose: "الغرض",
  content: "المحتوى المهم",
  pageFeatures: "الخصائص",
  actions: "إجراءات المستخدم",
  layout: "التخطيط",
  notes: "ملاحظات",
  colors: (p, s, b) => `الألوان: الأساسي ${p}، المميِّز ${s}، الخلفية ${b}`,
  mode: "الوضع",
  typography: "الخطوط",
  corners: "الزوايا",
  style: "الأسلوب",
  designFile: (file) => `\`${file}\``,
  designStatus: { missing: "لا يوجد تصميم بعد", uploaded: "مرفوع، لم يُعتمد بعد", approved: "معتمد", review: "معتمد (تغيّرت قرارات التصميم بعد الاعتماد — راجِعه)" },
  designNotes: "ملاحظات التصميم",
  frontendDifferences: "اختلافات يجب إصلاحها",
  frontendNotes: "ملاحظات",
  checklistDone: (n) => `عدد البنود المنجزة في قائمة تحقق الواجهة الأمامية: ${n}`,
  dataToRemember: "البيانات التي يجب أن يتذكّرها التطبيق",
  records: "السجلات التي ينشئها المستخدمون",
  persist: "يجب أن تبقى بعد تحديث الصفحة",
  table: (name) => `الجدول: ${name}`,
  field: (name, type, flags) => `${name} — ${type}${flags.length ? ` (${flags.join("، ")})` : ""}`,
  pk: "مفتاح أساسي",
  required: "مطلوب",
  references: (target) => `يشير إلى ${target}`,
  relationship: (parent, child, fk) => `سجل واحد في ${parent} يرتبط بعدة سجلات في ${child} (${fk})`,
  sql: "SQL المقترح",
  endpoint: (method, route) => `${method} ${route}`,
  feature: "الخاصية",
  inputs: "المدخلات",
  outputs: "المخرجات",
  tableLabel: "الجدول",
  mainFeature: "الخاصية الرئيسية",
  featureStatus: (feature, status) => `${feature}: ${status}`,
  remaining: "المشكلات المتبقية",
  selfTest: (n) => `عدد فحوصات الاختبار الذاتي الناجحة: ${n}`,
  bugs: "الأخطاء",
  confusing: "أجزاء مربكة",
  missing: "أشياء ناقصة",
  improvements: "تحسينات",
  liveUrl: "رابط التطبيق المباشر",
  name: {
    layout: layoutName,
    component: componentName,
    font: (id) => titleOf(t.fonts, id),
    radius: (id) => titleOf(t.radii, id),
    style: (id) => titleOf(t.styles, id),
    mode: (id) => (pick(t.modes, id) as string | undefined) ?? id,
    fieldType: (id) => titleOf(t.fieldTypes, id),
    status: (id) => (pick(t.verify.states, id) as string | undefined) ?? id,
  },
};

/** مخطّط المشروع كاملًا بصيغة Markdown (بعناوين عربية). */
export function blueprintText(d: AbpData): string {
  return renderBlueprintMarkdown(buildBlueprint(d), BLUEPRINT_LABELS);
}
