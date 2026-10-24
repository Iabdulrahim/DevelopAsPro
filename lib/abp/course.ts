/**
 * ABP — Build Your Own App: 5 workshops × 2 hours. This is the ONLY place that defines ABP steps,
 * their allowed fields and completion rules. Display text lives in messages/abp.en.ts / abp.ar.ts.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import type { ChecklistItem, StepCheck, StepDef } from "../steps";
import { isValidProjectUrl } from "../validation";
import { apiPlanIssues, API_LIMITS, describeApiIssue } from "./api-plan";
import { abpList, abpText, appFeatures, getApiPlan, getIdea, getLayouts, getPages, getSchema, getTheme, type AbpData, type AbpFieldKey } from "./data";
import { describeSchemaIssue, schemaIssues } from "./database";
import { designStatus, type DesignStatus } from "./designs";
import { describeIdeaIssue, ideaIssues } from "./idea";
import { CUSTOM_IDEA } from "./options";
import { describePageIssue, layoutIssues, pageIssues } from "./pages";
import { themeIssues } from "./theme";

export const ABP_WORKSHOPS = [1, 2, 3, 4, 5] as const;

export const ABP_CHECKLISTS = {
  concepts: ["nextjs", "react", "components", "pages", "reusable"],
  frontend: ["runs", "pages", "navigation", "components", "layout", "buttons", "responsive"],
  database: ["neon", "connection", "tables", "relations", "insert", "retrieve", "secrets"],
  core: ["action", "api", "db", "result", "ui", "refresh"],
  verify: ["request", "process", "store", "display", "errors"],
  selfTest: ["features", "forms", "navigation", "database", "mobile", "errors"],
  fix: ["codex", "bugs", "retest"],
  deploy: ["github", "import", "env", "deploy"],
  launch: ["opens", "tested", "data", "mobile"],
} as const;
export type AbpChecklistKey = keyof typeof ABP_CHECKLISTS;

export function abpChecklistItems(key: AbpChecklistKey, m: Messages): ChecklistItem[] {
  const labels = m.abp.checklists[key] as Record<string, string>;
  return ABP_CHECKLISTS[key].map((id) => ({ id, label: labels[id] }));
}

export type AbpStepDef = StepDef<AbpFieldKey, AbpData>;

function checklistWarning(d: AbpData, m: Messages, field: AbpFieldKey, key: AbpChecklistKey): StepCheck {
  const done = abpList(d, field);
  const missing = abpChecklistItems(key, m).filter((i) => !done.includes(i.id));
  return missing.length ? { warning: m.validation.checklistWarning(missing.map((i) => i.label), "") } : null;
}

const pageLabel = (d: AbpData, m: Messages, i: number) => getPages(d)[i]?.name || m.abp.pages.pageN(i + 1);

const RAW: Omit<AbpStepDef, "course">[] = [
  // ---------------- Workshop 1 · From Idea to App Design (App Builder) ----------------
  {
    id: "abp-idea-choose",
    session: 1,
    slug: "choose-idea",
    label: "1.1",
    fields: ["ideaCategory", "ideaChoice", "ideaCustom", "ideaProblem", "ideaUsers"],
    check: (d, m) => {
      const v = m.abp.validation;
      if (!abpText(d, "ideaCategory")) return { blocking: v.chooseCategory };
      if (!abpText(d, "ideaChoice")) return { blocking: v.chooseIdea };
      if (abpText(d, "ideaChoice") === CUSTOM_IDEA && abpText(d, "ideaCustom").length < 10) return { blocking: v.describeIdea };
      if (!abpText(d, "ideaUsers")) return { blocking: v.users };
      return null;
    },
  },
  {
    id: "abp-idea-refine",
    session: 1,
    slug: "refine-idea",
    label: "1.2",
    fields: ["idea"],
    check: (d, m) => {
      const idea = getIdea(d);
      if (!idea) return { blocking: m.abp.validation.importIdea };
      const issue = ideaIssues(idea)[0];
      return issue ? { blocking: m.abp.validation.ideaIncomplete(describeIdeaIssue(issue, m)) } : null;
    },
  },
  {
    id: "abp-pages",
    session: 1,
    slug: "plan-pages",
    label: "1.3",
    fields: ["pagePlan"],
    check: (d, m) => {
      const pages = getPages(d);
      const issue = pageIssues({ pages })[0];
      return issue ? { blocking: m.abp.validation.pagesIncomplete(describePageIssue(issue, m)) } : null;
    },
  },
  {
    id: "abp-layouts",
    session: 1,
    slug: "layout-builder",
    label: "1.4",
    fields: ["pageLayouts"],
    check: (d, m) => {
      const pages = getPages(d);
      if (!pages.length) return { blocking: m.abp.validation.pagesFirst };
      const issue = layoutIssues(pages, getLayouts(d))[0];
      if (!issue) return null;
      const page = pageLabel(d, m, issue.index);
      return { blocking: issue.code === "layout" ? m.abp.validation.chooseLayout(page) : m.abp.validation.chooseComponents(page) };
    },
  },
  {
    id: "abp-theme",
    session: 1,
    slug: "customize-design",
    label: "1.5",
    fields: ["appTheme"],
    check: (d, m) => {
      const theme = getTheme(d);
      if (!theme) return { blocking: m.abp.validation.theme(m.abp.theme.palette) };
      const issue = themeIssues(theme)[0];
      return issue ? { blocking: m.abp.validation.theme(m.abp.theme[issue.field]) } : null;
    },
  },
  { id: "abp-design-prompts", session: 1, slug: "design-prompts", label: "1.6", fields: [] },
  {
    id: "abp-design-upload",
    session: 1,
    slug: "upload-designs",
    label: "1.7",
    fields: ["designNotes"],
    check: (d, m) => {
      const pages = getPages(d);
      if (!pages.length) return { blocking: m.abp.validation.pagesFirst };
      const status = pages.map((p) => designStatus(d, p.id));
      const names = (wanted: DesignStatus) => pages.flatMap((_, i) => (status[i] === wanted ? [pageLabel(d, m, i)] : []));
      const missing = names("missing");
      if (missing.length) return { blocking: m.abp.validation.designsMissing(missing) };
      const unapproved = names("uploaded");
      if (unapproved.length) return { blocking: m.abp.validation.designsUnapproved(unapproved) };
      const review = names("review");
      return review.length ? { warning: m.abp.validation.designsReview(review) } : null;
    },
  },

  // ---------------- Workshop 2 · Build Your App Interface ----------------
  { id: "abp-fe-review", session: 2, slug: "review-design", label: "2.1", fields: [] },
  {
    id: "abp-fe-prepare",
    session: 2,
    slug: "prepare-frontend",
    label: "2.2",
    fields: ["frontendConcepts"],
    check: (d, m) => checklistWarning(d, m, "frontendConcepts", "concepts"),
  },
  { id: "abp-fe-prompt", session: 2, slug: "frontend-prompt", label: "2.3", fields: [] },
  {
    id: "abp-fe-checklist",
    session: 2,
    slug: "frontend-checklist",
    label: "2.4",
    fields: ["frontendChecklist"],
    check: (d, m) => checklistWarning(d, m, "frontendChecklist", "frontend"),
  },
  { id: "abp-fe-improve", session: 2, slug: "review-improve", label: "2.5", fields: ["frontendIssues", "frontendNotes"] },

  // ---------------- Workshop 3 · Design and Connect Your Database ----------------
  {
    id: "abp-db-data",
    session: 3,
    slug: "identify-data",
    label: "3.1",
    fields: ["dataRemember", "dataRecords", "dataPersist"],
    check: (d, m) => (abpText(d, "dataRemember") ? null : { blocking: m.abp.validation.dataRemember }),
  },
  {
    id: "abp-db-schema",
    session: 3,
    slug: "schema-builder",
    label: "3.2",
    fields: ["dbSchema"],
    check: (d, m) => {
      const schema = getSchema(d) ?? { tables: [], relations: [] };
      const issue = schemaIssues(schema)[0];
      return issue ? { blocking: m.abp.validation.schema(describeSchemaIssue(issue, schema, m)) } : null;
    },
  },
  {
    id: "abp-db-diagram",
    session: 3,
    slug: "database-diagram",
    label: "3.3",
    fields: ["dbSchema"],
    check: (d, m) => {
      const schema = getSchema(d) ?? { tables: [], relations: [] };
      const issue = schemaIssues(schema)[0];
      if (issue) return { blocking: m.abp.validation.schema(describeSchemaIssue(issue, schema, m)) };
      return schema.tables.length > 1 && !schema.relations.length ? { warning: m.abp.validation.noRelations } : null;
    },
  },
  { id: "abp-db-prompt", session: 3, slug: "database-prompt", label: "3.4", fields: [] },
  {
    id: "abp-db-checklist",
    session: 3,
    slug: "database-checklist",
    label: "3.5",
    fields: ["dbChecklist", "dbNotes"],
    check: (d, m) => checklistWarning(d, m, "dbChecklist", "database"),
  },

  // ---------------- Workshop 4 · Make Your App Work ----------------
  { id: "abp-api-flow", session: 4, slug: "data-flow", label: "4.1", fields: [] },
  {
    id: "abp-api-plan",
    session: 4,
    slug: "api-planner",
    label: "4.2",
    fields: ["apiPlan"],
    check: (d, m) => {
      const plan = getApiPlan(d) ?? { endpoints: [] };
      const issue = apiPlanIssues(plan, getSchema(d))[0];
      if (issue) return { blocking: m.abp.validation.api(describeApiIssue(issue, m)) };
      return plan.endpoints.length > API_LIMITS.soft ? { warning: m.abp.validation.apiMany(plan.endpoints.length) } : null;
    },
  },
  { id: "abp-api-prompts", session: 4, slug: "backend-prompts", label: "4.3", fields: [] },
  {
    id: "abp-api-core",
    session: 4,
    slug: "core-feature",
    label: "4.4",
    fields: ["coreFeature", "coreChecklist"],
    check: (d, m) => {
      const n = Number(abpText(d, "coreFeature"));
      if (!(n >= 1 && n <= Math.max(1, appFeatures(d).length))) return { blocking: m.abp.validation.coreFeature };
      return checklistWarning(d, m, "coreChecklist", "core");
    },
  },
  {
    id: "abp-api-verify",
    session: 4,
    slug: "connect-verify",
    label: "4.5",
    fields: ["verifyChecklist", "featureStatus", "remainingIssues"],
    check: (d, m) => checklistWarning(d, m, "verifyChecklist", "verify"),
  },

  // ---------------- Workshop 5 · Finish and Launch Your App ----------------
  {
    id: "abp-test-self",
    session: 5,
    slug: "self-test",
    label: "5.1",
    fields: ["selfTest", "selfTestNotes"],
    check: (d, m) =>
      abpList(d, "selfTest").length < ABP_CHECKLISTS.selfTest.length && !abpText(d, "selfTestNotes") ? { blocking: m.validation.selfTestNote } : null,
  },
  {
    id: "abp-test-improve",
    session: 5,
    slug: "test-improve",
    label: "5.2",
    fields: ["testBugs", "testConfusing", "testMissing", "testImprovements", "fixChecklist"],
    check: (d, m) => {
      const any = (["testBugs", "testConfusing", "testMissing", "testImprovements"] as const).some((k) => abpText(d, k));
      if (!any) return { blocking: m.abp.validation.observations };
      return checklistWarning(d, m, "fixChecklist", "fix");
    },
  },
  {
    id: "abp-deploy",
    session: 5,
    slug: "deploy",
    label: "5.3",
    fields: ["deployChecklist", "liveUrl", "launchChecklist"],
    check: (d, m) => (isValidProjectUrl(abpText(d, "liveUrl")) ? checklistWarning(d, m, "launchChecklist", "launch") : { blocking: m.validation.liveUrl }),
  },
  {
    id: "abp-present",
    session: 5,
    slug: "presentation",
    label: "5.4",
    fields: ["presStudentName", "presAppName", "presTagline", "presStyle", "presContent"],
    check: (d, m) => (d.presentationGeneratedAt ? null : { blocking: m.validation.generatePptx }),
  },
  { id: "abp-submit", session: 5, slug: "submit", label: "5.5", fields: [], ownCompletion: true },
];

export const ABP_STEPS: AbpStepDef[] = RAW.map((s) => ({ ...s, course: "abp" }));

export const ABP_SUBMIT_STEP = "abp-submit";
export const ABP_PRESENTATION_STEP = "abp-present";
export const ABP_DESIGN_UPLOAD_STEP = "abp-design-upload";

/** Server-side rule for the final submission (in addition to step locking). */
export function abpSubmitIssue(d: AbpData, m: Messages): string | null {
  return isValidProjectUrl(abpText(d, "liveUrl")) ? null : m.validation.liveUrl;
}
