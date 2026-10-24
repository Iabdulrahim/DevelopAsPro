/**
 * The shape of an ABP course project (course_projects.project_data JSONB, course_id = 'abp').
 * Every key a step may write is declared here with its type; structured sections are sanitised by
 * their canonical coercers. Server-written keys (`designs`, `presentationGeneratedAt`) are NOT in
 * ABP_FIELD_SPECS, so no step form can ever write them.
 * Pure module — safe to import from client components.
 */
import { isObject } from "../json-import";
import { normaliseProjectUrl } from "../validation";
import { sanitizeAbpPresContent } from "../presentation/abp-types";
import { coerceApiPlan, type AbpApiPlan } from "./api-plan";
import { coerceSchema, type AbpSchema } from "./database";
import { coerceDesigns, type AbpDesigns } from "./designs";
import { coerceIdea, type AbpIdea } from "./idea";
import { coercePageLayouts, coercePagePlan, type AbpPage, type AbpPageLayouts } from "./pages";
import { coerceTheme, type AbpTheme } from "./theme";

type TextSpec = { type: "text"; max: number };
type ListSpec = { type: "list" };
type ObjectSpec<T> = { type: "object"; coerce: (v: unknown) => T | null };

const text = (max: number): TextSpec => ({ type: "text", max });
const list: ListSpec = { type: "list" };
const object = <T>(coerce: (v: unknown) => T | null): ObjectSpec<T> => ({ type: "object", coerce });

export const FEATURE_STATES = ["done", "partial", "todo"] as const;
export type FeatureStatus = Record<string, (typeof FEATURE_STATES)[number]>;

function coerceFeatureStatus(v: unknown): FeatureStatus | null {
  if (!isObject(v)) return null;
  const out: FeatureStatus = {};
  for (const k of ["1", "2", "3"]) if ((FEATURE_STATES as readonly unknown[]).includes(v[k])) out[k] = v[k] as FeatureStatus[string];
  return out;
}

export const ABP_FIELD_SPECS = {
  // Workshop 1 — App Builder
  ideaCategory: text(40),
  ideaChoice: text(40),
  ideaCustom: text(600),
  ideaProblem: text(600),
  ideaUsers: text(400),
  idea: object(coerceIdea),
  pagePlan: object(coercePagePlan),
  pageLayouts: object(coercePageLayouts),
  appTheme: object(coerceTheme),
  designNotes: text(1000),
  // Workshop 2 — frontend
  frontendConcepts: list,
  frontendChecklist: list,
  frontendIssues: text(2000),
  frontendNotes: text(2000),
  // Workshop 3 — database
  dataRemember: text(1000),
  dataRecords: text(1000),
  dataPersist: text(1000),
  dbSchema: object(coerceSchema),
  dbChecklist: list,
  dbNotes: text(1500),
  // Workshop 4 — backend & API
  apiPlan: object(coerceApiPlan),
  coreFeature: text(1),
  coreChecklist: list,
  verifyChecklist: list,
  featureStatus: object(coerceFeatureStatus),
  remainingIssues: text(1500),
  // Workshop 5 — test, launch, present
  selfTest: list,
  selfTestNotes: text(2000),
  testBugs: text(800),
  testConfusing: text(800),
  testMissing: text(800),
  testImprovements: text(800),
  fixChecklist: list,
  deployChecklist: list,
  liveUrl: text(300),
  launchChecklist: list,
  presStudentName: text(80),
  presAppName: text(80),
  presTagline: text(140),
  presStyle: text(40),
  presContent: object(sanitizeAbpPresContent),
};

type Specs = typeof ABP_FIELD_SPECS;
export type AbpFieldKey = keyof Specs;

type ValueOf<S> = S extends ListSpec ? string[] : S extends ObjectSpec<infer T> ? T : string;

export type AbpData = { [K in AbpFieldKey]?: ValueOf<Specs[K]> } & {
  /** Server-written: uploaded design metadata per page id. */
  designs?: AbpDesigns;
  /** Server-written: last PPTX generation time. */
  presentationGeneratedAt?: string;
};

const MAX_LIST_ITEMS = 50;

/** Keep only the keys a step may write, coerce types and cap lengths. Unknown keys are dropped. */
export function sanitizeAbpPatch(allowed: readonly string[], input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of allowed) {
    if (!(key in ABP_FIELD_SPECS) || !(key in input)) continue;
    const spec = ABP_FIELD_SPECS[key as AbpFieldKey] as TextSpec | ListSpec | ObjectSpec<unknown>;
    const value = input[key];
    if (spec.type === "text") {
      if (typeof value === "string") out[key] = value.slice(0, spec.max);
    } else if (spec.type === "list") {
      if (Array.isArray(value))
        out[key] = value
          .filter((v): v is string => typeof v === "string")
          .slice(0, MAX_LIST_ITEMS)
          .map((v) => v.slice(0, 60));
    } else {
      const coerced = spec.coerce(value);
      if (coerced !== null) out[key] = coerced;
    }
  }
  if (typeof out.liveUrl === "string") out.liveUrl = normaliseProjectUrl(out.liveUrl);
  return out;
}

// ---------------------------------------------------------------------------
// Readers (always return well-formed values)

export function abpText(d: AbpData, key: AbpFieldKey): string {
  const v = d[key];
  return typeof v === "string" ? v.trim() : "";
}

export function abpList(d: AbpData, key: AbpFieldKey): string[] {
  const v = d[key];
  return Array.isArray(v) ? (v as string[]) : [];
}

export const getIdea = (d: AbpData): AbpIdea | null => coerceIdea(d.idea);
export const getPages = (d: AbpData): AbpPage[] => coercePagePlan(d.pagePlan)?.pages ?? [];
export const getLayouts = (d: AbpData): AbpPageLayouts => coercePageLayouts(d.pageLayouts) ?? {};
export const getTheme = (d: AbpData): AbpTheme | null => coerceTheme(d.appTheme);
export const getSchema = (d: AbpData): AbpSchema | null => coerceSchema(d.dbSchema);
export const getApiPlan = (d: AbpData): AbpApiPlan | null => coerceApiPlan(d.apiPlan);
export const getDesigns = (d: AbpData): AbpDesigns => coerceDesigns(d.designs);
export const getFeatureStatus = (d: AbpData): FeatureStatus => coerceFeatureStatus(d.featureStatus) ?? {};

/** The app's main features (1–3), from the refined idea. */
export function appFeatures(d: AbpData): string[] {
  return (getIdea(d)?.mainFeatures ?? []).filter(Boolean);
}

/** The app name, or "" when not saved yet. */
export function appName(d: AbpData): string {
  return getIdea(d)?.appName ?? "";
}
