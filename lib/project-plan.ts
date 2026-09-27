/**
 * The Final Project Plan (step 2.2) — the ONE canonical schema shared by:
 *   the S1-D prompt (PLAN_JSON_TEMPLATE) → the importer (importProjectPlan) → validation (planIssues)
 *   → the step form → persistence (coercePlan, key `structuredPlan`) → downstream prompts, Session 2
 *   and the presentation (getPlan / renderPlan).
 *
 * ChatGPT returns the plan as ONE strict JSON object. Keys are fixed English machine keys in every
 * language; only the VALUES may be Arabic or English. Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import type { ProjectData } from "./project-data";

export type PlanPage = { name: string; purpose: string; features: string[]; importantInformation: string[] };
export type PlanTable = { tableName: string; purpose: string; importantFields: string[] };
export type PlanApi = { method: string; route: string; purpose: string; input: string; output: string };
export type ScopeRules = { mustComplete: string[]; optional: string[]; doNotAddUnlessExtraTime: string[] };

export type ProjectPlan = {
  project: { name: string; purpose: string; targetUser: string };
  mainFeatures: string[];
  pages: PlanPage[];
  dataNeeded: string[];
  databasePlan: PlanTable[];
  apiPlan: PlanApi[];
  developmentPlan: string[];
  scopeRules: ScopeRules;
};

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export const PLAN_LIMITS = {
  features: 3,
  minPages: 3,
  maxPages: 4,
  maxTables: 15,
  maxApis: 30,
  maxListItems: 40,
  name: 120,
  text: 2000,
  item: 600,
} as const;

/** Top-level sections, in schema order (also used to label validation issues). */
export const PLAN_SECTIONS = [
  "project",
  "mainFeatures",
  "pages",
  "dataNeeded",
  "databasePlan",
  "apiPlan",
  "developmentPlan",
  "scopeRules",
] as const;
export type PlanSection = (typeof PLAN_SECTIONS)[number];

// ---------------------------------------------------------------------------
// Empty values & the template shown to ChatGPT

export const emptyPage = (): PlanPage => ({ name: "", purpose: "", features: [], importantInformation: [] });
export const emptyTable = (): PlanTable => ({ tableName: "", purpose: "", importantFields: [] });
export const emptyApi = (): PlanApi => ({ method: "GET", route: "", purpose: "", input: "", output: "" });

export function emptyPlan(): ProjectPlan {
  return {
    project: { name: "", purpose: "", targetUser: "" },
    mainFeatures: ["", "", ""],
    pages: [emptyPage(), emptyPage(), emptyPage()],
    dataNeeded: [],
    databasePlan: [emptyTable()],
    apiPlan: [emptyApi()],
    developmentPlan: [],
    scopeRules: { mustComplete: [], optional: [], doNotAddUnlessExtraTime: [] },
  };
}

/** The exact JSON schema embedded in the English AND Arabic S1-D prompts (keys never translated). */
export const PLAN_JSON_TEMPLATE = JSON.stringify(
  {
    project: { name: "", purpose: "", targetUser: "" },
    mainFeatures: ["", "", ""],
    pages: [{ name: "", purpose: "", features: [""], importantInformation: [""] }],
    dataNeeded: [""],
    databasePlan: [{ tableName: "", purpose: "", importantFields: [""] }],
    apiPlan: [{ method: "", route: "", purpose: "", input: "", output: "" }],
    developmentPlan: [""],
    scopeRules: { mustComplete: [""], optional: [""], doNotAddUnlessExtraTime: [""] },
  },
  null,
  2,
);

// ---------------------------------------------------------------------------
// Coercion (tolerant, never throws). Used for pasted JSON and for every save.

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Normalises line endings and trims; keeps multi-line text intact. */
function str(v: unknown, max: number): string {
  if (typeof v === "number" || typeof v === "boolean") v = String(v);
  if (typeof v !== "string") return "";
  return v.replace(/\r\n?/g, "\n").trim().slice(0, max);
}

/** One list item on a single line ("Name: description" objects are joined too). */
function item(v: unknown): string {
  if (isObject(v)) v = Object.values(v).map((x) => str(x, PLAN_LIMITS.item)).filter(Boolean).join(" — ");
  return str(v, PLAN_LIMITS.item).replace(/\s*\n\s*/g, " ");
}

/** Strips a leading bullet or "1." / "1)" marker from a line. */
function unbullet(line: string): string {
  return line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
}

/** Textarea text (one item per line) → list. Shared by the importer and the step form. */
export function textToList(text: string): string[] {
  return text.split(/\r?\n/).map(unbullet).filter(Boolean);
}

/** Array → list of strings. A plain string becomes its lines (or its comma parts when `commas`). */
function list(v: unknown, opts: { keepEmpty?: boolean; commas?: boolean } = {}): string[] {
  let items: string[];
  if (Array.isArray(v)) items = v.map(item);
  else if (typeof v === "string") {
    const lines = textToList(v);
    items = opts.commas && lines.length === 1 ? lines[0].split(/\s*[,،]\s*/) : lines;
  } else return [];
  if (!opts.keepEmpty) items = items.filter(Boolean);
  return items.slice(0, PLAN_LIMITS.maxListItems);
}

function objects<T>(v: unknown, max: number, map: (o: Record<string, unknown>) => T): T[] {
  return Array.isArray(v) ? v.filter(isObject).slice(0, max).map(map) : [];
}

function coercePage(o: Record<string, unknown>): PlanPage {
  return {
    name: str(o.name, PLAN_LIMITS.name),
    purpose: str(o.purpose, PLAN_LIMITS.text),
    features: list(o.features),
    importantInformation: list(o.importantInformation),
  };
}

function coerceTable(o: Record<string, unknown>): PlanTable {
  return {
    tableName: str(o.tableName, PLAN_LIMITS.name),
    purpose: str(o.purpose, PLAN_LIMITS.text),
    importantFields: list(o.importantFields, { commas: true }),
  };
}

function coerceApi(o: Record<string, unknown>): PlanApi {
  let method = str(o.method, 10).toUpperCase();
  let route = str(o.route, PLAN_LIMITS.name);
  // "GET /api/goals" written into the route → split it (the route itself is kept exactly as written)
  const combined = route.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\S.*)$/i);
  if (combined) {
    route = combined[2];
    method ||= combined[1].toUpperCase();
  }
  return {
    method,
    route,
    purpose: str(o.purpose, PLAN_LIMITS.text),
    input: str(o.input, PLAN_LIMITS.text),
    output: str(o.output, PLAN_LIMITS.text),
  };
}

/**
 * Any value → a well-formed ProjectPlan (missing parts become empty), or null if it is not an object.
 * Does NOT check required content — that is `planIssues`. Used to sanitise every save.
 */
export function coercePlan(value: unknown): ProjectPlan | null {
  if (!isObject(value)) return null;
  const project = isObject(value.project) ? value.project : {};
  const scope = isObject(value.scopeRules) ? value.scopeRules : {};
  return {
    project: {
      name: str(project.name, PLAN_LIMITS.name),
      purpose: str(project.purpose, PLAN_LIMITS.text),
      targetUser: str(project.targetUser, PLAN_LIMITS.text),
    },
    // Keep empty slots so the form's three feature inputs stay in place while editing.
    mainFeatures: list(value.mainFeatures, { keepEmpty: true }).slice(0, 10),
    pages: objects(value.pages, 10, coercePage),
    dataNeeded: list(value.dataNeeded),
    databasePlan: objects(value.databasePlan, PLAN_LIMITS.maxTables, coerceTable),
    apiPlan: objects(value.apiPlan, PLAN_LIMITS.maxApis, coerceApi),
    developmentPlan: list(value.developmentPlan),
    scopeRules: {
      mustComplete: list(scope.mustComplete),
      optional: list(scope.optional),
      doNotAddUnlessExtraTime: list(scope.doNotAddUnlessExtraTime),
    },
  };
}

// ---------------------------------------------------------------------------
// Validation

/** A problem with a plan. `index` is 0-based; `field` is the machine key inside the item. */
export type PlanIssue =
  | { code: "missing"; section: PlanSection; index?: number; field?: string }
  | { code: "count"; section: "mainFeatures" | "pages"; found: number }
  | { code: "method"; section: "apiPlan"; index: number; value: string };

/** Content rules for a complete plan (used after import and before "Save & Continue"). */
export function planIssues(plan: ProjectPlan): PlanIssue[] {
  const issues: PlanIssue[] = [];
  for (const field of ["name", "purpose", "targetUser"] as const)
    if (!plan.project[field]) issues.push({ code: "missing", section: "project", field });

  const features = plan.mainFeatures.filter(Boolean);
  if (plan.mainFeatures.length !== PLAN_LIMITS.features || features.length !== plan.mainFeatures.length)
    issues.push({ code: "count", section: "mainFeatures", found: features.length });

  if (plan.pages.length < PLAN_LIMITS.minPages || plan.pages.length > PLAN_LIMITS.maxPages)
    issues.push({ code: "count", section: "pages", found: plan.pages.length });
  plan.pages.forEach((p, index) => {
    if (!p.name) issues.push({ code: "missing", section: "pages", index, field: "name" });
    if (!p.purpose) issues.push({ code: "missing", section: "pages", index, field: "purpose" });
  });

  plan.databasePlan.forEach((t, index) => {
    if (!t.tableName) issues.push({ code: "missing", section: "databasePlan", index, field: "tableName" });
  });
  plan.apiPlan.forEach((a, index) => {
    if (!(HTTP_METHODS as readonly string[]).includes(a.method)) issues.push({ code: "method", section: "apiPlan", index, value: a.method });
    if (!a.route) issues.push({ code: "missing", section: "apiPlan", index, field: "route" });
  });
  return issues;
}

/** Required keys that must be PRESENT in pasted JSON (so a truncated answer is never imported). */
function missingKeys(raw: Record<string, unknown>): PlanIssue[] {
  const issues: PlanIssue[] = [];
  for (const section of PLAN_SECTIONS) {
    const value = raw[section];
    const ok = section === "project" || section === "scopeRules" ? isObject(value) : Array.isArray(value) || typeof value === "string";
    if (!ok) issues.push({ code: "missing", section });
  }
  if (Array.isArray(raw.pages))
    raw.pages.forEach((p, index) => {
      if (!isObject(p)) issues.push({ code: "missing", section: "pages", index });
    });
  return issues;
}

// ---------------------------------------------------------------------------
// Import: pasted ChatGPT answer → validated plan (atomic: returns a plan only if everything passed)

export type PlanImportResult =
  | { ok: true; plan: ProjectPlan }
  | { ok: false; stage: "empty" | "extract" | "parse" | "validate"; issues: PlanIssue[]; legacyMarkdown: boolean };

/** Removes invisible characters that break JSON.parse (BOM, zero-width, non-breaking spaces). */
function normalise(raw: string): string {
  return raw
    .replace(/[\uFEFF\u200B-\u200D\u2060]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n")
    .trim();
}

/** End index (inclusive) of the balanced {...} starting at `start`, respecting strings; -1 if unbalanced. */
function matchBrace(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i;
  }
  return -1;
}

/**
 * Small, safe repairs for common copy/paste damage: raw line breaks/tabs inside strings and
 * trailing commas. String contents are never otherwise changed.
 */
function repairJson(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") {
        out += c + (text[i + 1] ?? "");
        i++;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else if (c === "\n") out += "\\n";
      else if (c === "\t") out += "\\t";
      else out += c;
    } else if (c === '"') {
      inString = true;
      out += c;
    } else if (c === ",") {
      const rest = text.slice(i + 1).match(/^\s*([}\]])/);
      if (!rest) out += c; // drop trailing comma before } or ]
    } else out += c;
  }
  return out;
}

function tryParse(candidate: string): unknown {
  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(repairJson(candidate));
    } catch {
      return undefined;
    }
  }
}

/** Does the text look like the older Markdown "PROJECT PLAN" answer? */
function looksLikeLegacyMarkdown(text: string): boolean {
  return /(?:^|\n)\s*#*\s*\**\s*(?:project plan|خطة المشروع|application pages|صفحات التطبيق)(?:\s|\*|:|$)/i.test(text);
}

/** A plan object has at least one plan section (or wraps one, e.g. { "projectPlan": { … } }). */
function isPlanObject(v: unknown): v is Record<string, unknown> {
  if (!isObject(v)) return false;
  const hasSection = (o: Record<string, unknown>) => PLAN_SECTIONS.some((k) => k in o);
  const only = Object.values(v);
  return hasSection(v) || (only.length === 1 && isObject(only[0]) && hasSection(only[0]));
}

/**
 * Finds the plan object in a pasted answer. Tolerates ```json fences and short text before/after:
 * tries each "{" in turn and returns the first plan-shaped object that parses.
 */
export function extractPlanJson(raw: string): { found: boolean; value?: Record<string, unknown> } {
  const text = normalise(raw);
  let found = false;
  let from = 0;
  for (let attempts = 0; attempts < 25; attempts++) {
    const start = text.indexOf("{", from);
    if (start === -1) break;
    found = true;
    const end = matchBrace(text, start);
    const value = tryParse(end === -1 ? text.slice(start) : text.slice(start, end + 1));
    // Nested objects of a cut-off answer (e.g. just "project") are not mistaken for the plan.
    if (isPlanObject(value)) return { found, value };
    from = start + 1;
  }
  return { found };
}

/**
 * PARSE → VALIDATE → NORMALISE. Returns a complete plan only when every step succeeded,
 * so a failed import can never leave the form half-overwritten.
 */
export function importProjectPlan(raw: string): PlanImportResult {
  const text = normalise(raw);
  if (!text) return { ok: false, stage: "empty", issues: [], legacyMarkdown: false };

  const { found, value } = extractPlanJson(text);
  if (!value) {
    const legacyMarkdown = looksLikeLegacyMarkdown(text);
    return { ok: false, stage: found && !legacyMarkdown ? "parse" : "extract", issues: [], legacyMarkdown };
  }

  // ChatGPT sometimes wraps the object: { "projectPlan": { … } }
  const only = Object.values(value);
  const root = !("project" in value) && only.length === 1 && isObject(only[0]) ? only[0] : value;

  const missing = missingKeys(root);
  const plan = coercePlan(root) as ProjectPlan;
  // Report absent sections first; content rules only for the sections that are present.
  const absent = new Set(missing.map((i) => i.section));
  const issues = [...missing, ...planIssues(plan).filter((i) => !absent.has(i.section))];
  if (issues.length) return { ok: false, stage: "validate", issues, legacyMarkdown: false };
  return { ok: true, plan };
}

// ---------------------------------------------------------------------------
// Reading the saved plan

/** The saved structured plan, or null (older students may only have the text `projectPlan`). */
export function getPlan(d: ProjectData): ProjectPlan | null {
  const plan = coercePlan(d.structuredPlan);
  if (!plan) return null;
  const hasContent = plan.project.name || plan.pages.some((p) => p.name) || plan.mainFeatures.some(Boolean);
  return hasContent ? plan : null;
}

/** True when the student has a usable plan (structured, or the older pasted text). */
export function hasProjectPlan(d: ProjectData): boolean {
  const plan = getPlan(d);
  if (plan) return planIssues(plan).length === 0;
  return typeof d.projectPlan === "string" && d.projectPlan.trim().length >= 80;
}

export const pageNames = (plan: ProjectPlan) => plan.pages.map((p) => p.name).filter(Boolean);
export const tableNames = (plan: ProjectPlan) => plan.databasePlan.map((t) => t.tableName).filter(Boolean);
export const apiLines = (plan: ProjectPlan) => plan.apiPlan.filter((a) => a.route).map((a) => `${a.method} ${a.route}`);

// ---------------------------------------------------------------------------
// Rendering the plan as readable text inside later prompts (labels come from lib/prompts/{en,ar})

export type PlanLabels = {
  title: string;
  project: string;
  projectName: string;
  projectPurpose: string;
  targetUser: string;
  mainFeatures: string;
  pages: string;
  page: (n: number) => string;
  pageName: string;
  pagePurpose: string;
  pageFeatures: string;
  pageInformation: string;
  dataNeeded: string;
  database: string;
  table: (n: number) => string;
  tableName: string;
  tablePurpose: string;
  tableFields: string;
  api: string;
  endpoint: (n: number) => string;
  method: string;
  route: string;
  apiPurpose: string;
  input: string;
  output: string;
  developmentPlan: string;
  scopeRules: string;
  mustComplete: string;
  optional: string;
  doNotAdd: string;
  none: string;
};

/** The structured plan as Markdown, in the prompt's language. Student text is inserted as saved. */
export function renderPlan(plan: ProjectPlan, l: PlanLabels): string {
  const bullets = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : `- ${l.none}`);
  const numbered = (items: string[]) => (items.length ? items.map((i, n) => `${n + 1}. ${i}`).join("\n") : l.none);
  const value = (s: string) => s || l.none;
  const out: string[] = [
    `# ${l.title}`,
    `## ${l.project}\n${l.projectName}: ${value(plan.project.name)}\n${l.projectPurpose}: ${value(plan.project.purpose)}\n${l.targetUser}: ${value(plan.project.targetUser)}`,
    `## ${l.mainFeatures}\n${numbered(plan.mainFeatures.filter(Boolean))}`,
    `## ${l.pages}`,
    ...plan.pages.map(
      (p, i) =>
        `### ${l.page(i + 1)}\n${l.pageName}: ${value(p.name)}\n${l.pagePurpose}: ${value(p.purpose)}\n${l.pageFeatures}:\n${bullets(p.features)}\n${l.pageInformation}:\n${bullets(p.importantInformation)}`,
    ),
    `## ${l.dataNeeded}\n${bullets(plan.dataNeeded)}`,
    `## ${l.database}`,
    ...(plan.databasePlan.length
      ? plan.databasePlan.map(
          (t, i) =>
            `### ${l.table(i + 1)}\n${l.tableName}: ${value(t.tableName)}\n${l.tablePurpose}: ${value(t.purpose)}\n${l.tableFields}:\n${bullets(t.importantFields)}`,
        )
      : [l.none]),
    `## ${l.api}`,
    ...(plan.apiPlan.length
      ? plan.apiPlan.map(
          (a, i) =>
            `### ${l.endpoint(i + 1)}\n${l.method}: ${value(a.method)}\n${l.route}: ${value(a.route)}\n${l.apiPurpose}: ${value(a.purpose)}\n${l.input}: ${value(a.input)}\n${l.output}: ${value(a.output)}`,
        )
      : [l.none]),
    `## ${l.developmentPlan}\n${numbered(plan.developmentPlan)}`,
    `## ${l.scopeRules}\n${l.mustComplete}:\n${bullets(plan.scopeRules.mustComplete)}\n${l.optional}:\n${bullets(plan.scopeRules.optional)}\n${l.doNotAdd}:\n${bullets(plan.scopeRules.doNotAddUnlessExtraTime)}`,
  ];
  return out.join("\n\n");
}

// ---------------------------------------------------------------------------
// Human-readable issues (interface language)

/** One validation issue as a sentence in the student's interface language. */
export function describePlanIssue(issue: PlanIssue, m: Messages): string {
  const t = m.s1.plan;
  const itemLabel = (section: PlanSection, index: number) =>
    section === "pages" ? t.page(index + 1) : section === "databasePlan" ? t.table(index + 1) : section === "apiPlan" ? t.api(index + 1) : t.sections[section];
  if (issue.code === "count") return issue.section === "pages" ? t.issue.pages(issue.found) : t.issue.features(issue.found);
  if (issue.code === "method") return t.issue.method(itemLabel("apiPlan", issue.index), issue.value);
  if (!issue.field) return t.issue.missingSection(issue.index === undefined ? t.sections[issue.section] : itemLabel(issue.section, issue.index));
  const where = issue.index === undefined ? t.sections[issue.section] : itemLabel(issue.section, issue.index);
  return t.issue.missingField(where, t.fields[issue.field] ?? issue.field);
}
