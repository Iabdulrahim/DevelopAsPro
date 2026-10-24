/**
 * Shared building blocks for the English ABP prompts (lib/prompts/en/abp1…abp5.ts).
 * All prompt text lives in lib/prompts/* — never inside UI components.
 * Student text is inserted exactly as saved; option ids are shown with their English names.
 */
import { buildBlueprint, renderBlueprintMarkdown, type BlueprintLabels } from "@/lib/abp/blueprint";
import { abpText, appFeatures, getIdea, getLayouts, getPages, getSchema, getTheme, getApiPlan, type AbpData } from "@/lib/abp/data";
import { packageDesignPath } from "@/lib/abp/blueprint";
import { pageRoutes } from "@/lib/abp/routes";
import { primaryKeyOf, relationLines, schemaToSql } from "@/lib/abp/database";
import { CUSTOM_IDEA, FONT_SUGGESTIONS, RADIUS_PX, isCategoryId } from "@/lib/abp/options";
import { abp as t } from "@/messages/abp.en";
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

/** The starting point chosen in Step 1.1 (category + idea or own idea + problem + users). */
export function startingPoint(d: AbpData): string {
  const category = abpText(d, "ideaCategory");
  const choice = abpText(d, "ideaChoice");
  const idea =
    choice === CUSTOM_IDEA
      ? abpText(d, "ideaCustom")
      : choice
        ? `${titleOf(t.ideas as Record<string, { title: string }>, choice)} — ${(pick(t.ideas, choice) as { description: string } | undefined)?.description ?? ""}`
        : "";
  return `Topic: ${isCategoryId(category) ? t.categories[category].title : val(category)}
Idea: ${val(idea)}
Problem or need: ${abpText(d, "ideaProblem") || "(not written yet — help me find it)"}
Target users: ${val(abpText(d, "ideaUsers"))}`;
}

export function appName(d: AbpData): string {
  return getIdea(d)?.appName || "My App";
}

export function numberedFeatures(d: AbpData): string {
  const f = appFeatures(d);
  return f.length ? f.map((x, i) => `${i + 1}. ${x}`).join("\n") : MISSING;
}

/** The refined idea from Step 1.2. */
export function ideaContext(d: AbpData): string {
  const idea = getIdea(d);
  return `App name: ${val(idea?.appName)}
Problem: ${val(idea?.problem)}
Target users: ${val(idea?.targetUsers)}
Solution: ${val(idea?.solution)}
Main features:
${numberedFeatures(d)}
Why it is useful: ${val(idea?.whyUseful)}`;
}

/** Suggested route for each page: the first page is "/", the others "/<name>". */
export { pageRoutes };

const bullets = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- (none)");

/** All pages with their content, layout, components and design file. */
export function pagesContext(d: AbpData, opts: { routes?: boolean; designs?: boolean } = {}): string {
  const pages = getPages(d);
  if (!pages.length) return MISSING;
  const layouts = getLayouts(d);
  const routes = pageRoutes(d);
  return pages
    .map((p, i) => {
      const l = layouts[p.id];
      const lines = [
        `### Page ${i + 1}: ${p.name || MISSING}`,
        opts.routes ? `Route: ${routes[i]}` : "",
        `Purpose: ${val(p.purpose)}`,
        `Important content:\n${bullets(p.importantContent)}`,
        `Features on this page:\n${bullets(p.features)}`,
        `What the user can do:\n${bullets(p.userActions)}`,
        `Layout: ${l?.layout ? `${layoutName(l.layout)} — ${(pick(t.layouts, l.layout) as { description: string }).description}` : "(not chosen)"}`,
        `UI components: ${l?.components.length ? l.components.map(componentName).join(", ") : "(not chosen)"}`,
        l?.notes ? `Notes: ${l.notes}` : "",
        opts.designs ? `Approved design image: ${packageDesignPath(d, p.id) ?? "(no approved design — follow the description)"}` : "",
      ];
      return lines.filter(Boolean).join("\n");
    })
    .join("\n\n");
}

/** The student's design decisions from Step 1.5. */
export function themeContext(d: AbpData): string {
  const th = getTheme(d);
  if (!th) return MISSING;
  return `- Colours: primary ${th.primary} (main buttons, links, active items), accent ${th.secondary} (highlights, badges), background ${th.background}.
- Mode: ${t.modes[th.mode]}.
- Typography: ${th.font ? `${t.fonts[th.font].title} — for example ${FONT_SUGGESTIONS[th.font]}` : "(not chosen)"}.
- Corners: ${th.radius ? `${t.radii[th.radius].title} (about ${RADIUS_PX[th.radius]}px radius on cards, inputs and buttons)` : "(not chosen)"}.
- Overall style: ${th.style ? `${t.styles[th.style].title} — ${t.styles[th.style].description}` : "(not chosen)"}.`;
}

/** Tables, fields and relationships from Workshop 3. */
export function schemaContext(d: AbpData): string {
  const s = getSchema(d);
  if (!s?.tables.length) return MISSING;
  const tables = s.tables
    .map((tb) => {
      const fields = tb.fields
        .map((f) => {
          const rel = s.relations.find((r) => r.fkFieldId === f.id && r.childTableId === tb.id);
          const parent = rel && s.tables.find((x) => x.id === rel.parentTableId);
          const flags = [f.primaryKey ? "primary key" : "", f.required && !f.primaryKey ? "required" : "", parent ? `foreign key → ${parent.name}.${primaryKeyOf(parent)?.name ?? "id"}` : ""].filter(Boolean);
          return `  - ${f.name} (${t.fieldTypes[f.type].title}${flags.length ? `, ${flags.join(", ")}` : ""})`;
        })
        .join("\n");
      return `- ${tb.name}${tb.purpose ? ` — ${tb.purpose}` : ""}\n${fields}`;
    })
    .join("\n");
  const rels = relationLines(s, "many");
  return `${tables}${rels.length ? `\n\nRelationships (one-to-many):\n${rels.map((r) => `- ${r}`).join("\n")}` : ""}`;
}

export function schemaSql(d: AbpData): string {
  const s = getSchema(d);
  return s?.tables.length ? schemaToSql(s) : MISSING;
}

/** The API plan from Workshop 4. */
export function apiContext(d: AbpData): string {
  const plan = getApiPlan(d);
  const schema = getSchema(d);
  if (!plan?.endpoints.length) return MISSING;
  return plan.endpoints
    .map((e) => {
      const table = schema?.tables.find((x) => x.id === e.tableId)?.name;
      return `- ${e.method} ${e.route} — ${val(e.purpose)}${e.feature ? `\n  Feature: ${e.feature}` : ""}${e.inputs ? `\n  Input: ${e.inputs}` : ""}${e.outputs ? `\n  Output: ${e.outputs}` : ""}${table ? `\n  Table: ${table}` : ""}`;
    })
    .join("\n");
}

export const STUDENT_NOTE = "I am a student (13–16 years old) in the ABP course. Explain things simply and keep my project small.";

export const BLUEPRINT_LABELS: BlueprintLabels = {
  title: (app) => `PROJECT BLUEPRINT — ${app}`,
  intro: "Generated by App Studio (ABP — Build Your Own App) from the student's saved decisions. Use it as the single source of truth for this app.",
  none: "(none yet)",
  sections: {
    idea: "App Idea",
    audience: "Target Audience",
    features: "Main Features",
    pages: "Pages",
    layouts: "UI Layouts",
    components: "UI Components",
    theme: "Colours and Typography",
    designs: "Approved UI Design References",
    frontend: "Frontend Plan",
    database: "Database Tables and Relationships",
    api: "API Definitions",
    implementation: "Implementation Status",
    testing: "Testing Results",
    deployment: "Deployment",
  },
  appName: "App name",
  problem: "Problem",
  solution: "Solution",
  whyUseful: "Why it is useful",
  page: (n, name) => `Page ${n}: ${name}`,
  purpose: "Purpose",
  content: "Important content",
  pageFeatures: "Features",
  actions: "User actions",
  layout: "Layout",
  notes: "Notes",
  colors: (p, s, b) => `Colours: primary ${p}, accent ${s}, background ${b}`,
  mode: "Mode",
  typography: "Typography",
  corners: "Corners",
  style: "Style",
  designFile: (file) => `\`${file}\``,
  designStatus: { missing: "no design yet", uploaded: "uploaded, not approved", approved: "approved", review: "approved (design decisions changed since — review)" },
  designNotes: "Design notes",
  frontendDifferences: "Differences to fix",
  frontendNotes: "Notes",
  checklistDone: (n) => `${n} frontend checklist items done`,
  dataToRemember: "Data to remember",
  records: "Records users create",
  persist: "Must persist after refresh",
  table: (name) => `Table: ${name}`,
  field: (name, type, flags) => `${name} — ${type}${flags.length ? ` (${flags.join(", ")})` : ""}`,
  pk: "primary key",
  required: "required",
  references: (target) => `references ${target}`,
  relationship: (parent, child, fk) => `One ${parent} has many ${child} (${fk})`,
  sql: "Suggested SQL",
  endpoint: (method, route) => `${method} ${route}`,
  feature: "Feature",
  inputs: "Inputs",
  outputs: "Output",
  tableLabel: "Table",
  mainFeature: "Main feature",
  featureStatus: (feature, status) => `${feature}: ${status}`,
  remaining: "Remaining issues",
  selfTest: (n) => `${n} self-test checks passed`,
  bugs: "Bugs",
  confusing: "Confusing",
  missing: "Missing",
  improvements: "Improvements",
  liveUrl: "Live URL",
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

/** The whole Project Blueprint as Markdown (English labels). */
export function blueprintText(d: AbpData): string {
  return renderBlueprintMarkdown(buildBlueprint(d), BLUEPRINT_LABELS);
}
