/**
 * Editable ABP presentation content (Workshop 5 · Step 4), stored in project_data.presContent of
 * the ABP course project. Pure module.
 */
import { isObject } from "../json-import";

export type AbpPresContent = {
  title: { appName: string; tagline: string; studentName: string };
  problem: { problem: string; audience: string };
  solution: { solution: string; features: string[] };
  pages: { name: string; purpose: string }[];
  database: { summary: string; tables: string[] };
  lessons: string[];
};

/** ABP decks use the CamelCode themes only (no banking theme). */
export const ABP_PRESENTATION_STYLES = ["Professional", "Modern", "Minimal", "Technology"] as const;

export const ABP_PRES_LIMITS = {
  appName: 60,
  tagline: 110,
  studentName: 60,
  problem: 260,
  audience: 200,
  solution: 280,
  feature: 90,
  maxFeatures: 3,
  pageName: 40,
  pagePurpose: 120,
  maxPages: 3,
  dbSummary: 220,
  table: 40,
  maxTables: 6,
  lesson: 120,
  maxLessons: 4,
} as const;

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, n).map((x) => x.slice(0, max)) : []);
const o = (v: unknown): Record<string, unknown> => (isObject(v) ? v : {});

export function sanitizeAbpPresContent(value: unknown): AbpPresContent | null {
  if (!isObject(value)) return null;
  const L = ABP_PRES_LIMITS;
  const title = o(value.title);
  const problem = o(value.problem);
  const solution = o(value.solution);
  const database = o(value.database);
  return {
    title: { appName: s(title.appName, L.appName), tagline: s(title.tagline, L.tagline), studentName: s(title.studentName, L.studentName) },
    problem: { problem: s(problem.problem, L.problem), audience: s(problem.audience, L.audience) },
    solution: { solution: s(solution.solution, L.solution), features: list(solution.features, L.maxFeatures, L.feature) },
    pages: (Array.isArray(value.pages) ? value.pages : []).slice(0, L.maxPages).map((p) => ({ name: s(o(p).name, L.pageName), purpose: s(o(p).purpose, L.pagePurpose) })),
    database: { summary: s(database.summary, L.dbSummary), tables: list(database.tables, L.maxTables, L.table) },
    lessons: list(value.lessons, L.maxLessons, L.lesson),
  };
}
