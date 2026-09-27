/**
 * Builds the presentation content automatically from the student's saved project.
 * Pure module (client + server). The student can edit the result in step 4.2.
 */
import { chosenProblemText } from "../course";
import type { Locale } from "../i18n/config";
import { getMessages } from "../i18n/messages";
import { extractApis, extractPages, extractTables, lines, splitFeature } from "../parsers";
import { val, type ProjectData } from "../project-data";
import { apiLines, getPlan, pageNames, tableNames } from "../project-plan";
import type { PresentationContent, TechLevel } from "./types";

/** Maximum lengths keep every slide readable and prevent text overflow in the PPTX. */
export const LIMITS = {
  projectName: 60,
  tagline: 110,
  studentName: 60,
  problem: 260,
  targetUser: 180,
  whyItMatters: 220,
  solution: 280,
  whyUseful: 240,
  featureName: 48,
  featureDescription: 170,
  page: 70,
  maxPages: 4,
  layer: 190,
  demoStep: 110,
  maxDemoSteps: 5,
  aiBullet: 90,
  maxAiBullets: 4,
} as const;

/** "add an expense" → "Add an expense" */
export function capitalise(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** Short phrase for use inside a sentence: shortened, without trailing punctuation. */
export function phrase(text: string, max: number): string {
  return shorten(text, max).replace(/[.!?…:;,،؛؟]+$/, "").trim();
}

/** Collapses whitespace and shortens at a sentence or word boundary. */
export function shorten(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.55) return cut.slice(0, sentence + 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.5 ? space : max - 1).replace(/[,;:\-–—،؛]$/, "")}…`;
}

export function highlightIndex(d: ProjectData): number {
  const n = Number(val(d, "presHighlight"));
  return n >= 1 && n <= 3 ? n - 1 : 0;
}

export function techLevel(d: ProjectData): TechLevel {
  const t = val(d, "presTechLevel");
  return t === "Simple" || t === "More Technical" ? t : "Balanced";
}

// Pages/tables/APIs come from the structured Final Project Plan (step 2.2); students who saved the
// older pasted-text plan fall back to the text extractors. Tables/APIs prefer the later backend plan.

export function projectPages(d: ProjectData): string[] {
  const plan = getPlan(d);
  if (plan) return pageNames(plan).slice(0, LIMITS.maxPages);
  const fromPlan = extractPages(val(d, "projectPlan")).map((p) => p.name);
  const pages = fromPlan.length ? fromPlan : lines(val(d, "planPages")).map((l) => l.split(/\s[—–-]\s/)[0]);
  return pages.slice(0, LIMITS.maxPages);
}

export function projectTables(d: ProjectData): string[] {
  const fromBackend = extractTables(val(d, "backendPlan"));
  if (fromBackend.length) return fromBackend;
  const plan = getPlan(d);
  if (plan) return tableNames(plan);
  const fromPlan = extractTables(val(d, "projectPlan"));
  return fromPlan.length ? fromPlan : lines(val(d, "planTables"));
}

export function projectApis(d: ProjectData): string[] {
  const fromBackend = extractApis(val(d, "backendPlan"));
  if (fromBackend.length) return fromBackend;
  const plan = getPlan(d);
  if (plan) return apiLines(plan);
  const fromPlan = extractApis(val(d, "projectPlan"));
  return fromPlan.length ? fromPlan : lines(val(d, "planApis"));
}

function listPhrase(items: string[], max: number, locale: Locale): string {
  const shown = items.slice(0, max);
  const more = items.length - shown.length;
  // Arabic comma only between Arabic items; technical names (routes, tables) keep a Latin comma
  const arabicItems = locale === "ar" && shown.some((s) => /[\u0600-\u06FF]/.test(s));
  return shown.join(arabicItems ? "، " : ", ") + (more > 0 ? getMessages(locale).presentation.generated.more(more) : "");
}

/** Slide content generated from saved data. System phrases follow `locale`; student text is kept as saved. */
export function buildPresentationContent(d: ProjectData, locale: Locale): PresentationContent {
  const m = getMessages(locale);
  const g = m.presentation.generated;
  const features = (["feature1", "feature2", "feature3"] as const).map((k, i) => {
    const f = splitFeature(val(d, k));
    return {
      name: shorten(f.name || m.presentation.featureFallback(i + 1), LIMITS.featureName),
      description: capitalise(shorten(f.description, LIMITS.featureDescription)),
    };
  });
  const hi = highlightIndex(d);
  const level = techLevel(d);
  const pages = projectPages(d);
  const tables = projectTables(d);
  const apis = projectApis(d);
  const url = val(d, "vercelUrl");

  const frontend = level === "Simple" ? g.frontendSimple : g.frontend(pages.length ? listPhrase(pages, 4, locale) : "");
  const api = level === "Simple" || !apis.length ? g.apiSimple : g.api(listPhrase(apis, level === "More Technical" ? 5 : 3, locale));
  const database =
    level === "Simple" || !tables.length ? g.databaseSimple : g.database(listPhrase(tables, level === "More Technical" ? 5 : 3, locale));

  const others = features.filter((_, i) => i !== hi).map((f) => f.name);
  const demoSteps = [g.demoOpen(Boolean(url)), g.demoHighlight(features[hi].name), g.demoOthers(others), g.demoRefresh];

  const codex = [...g.codex];
  if (val(d, "finalImprovementStatus") === "done" && val(d, "finalImprovement"))
    codex.push(shorten(g.finalImprovement(val(d, "finalImprovement")), LIMITS.aiBullet));

  return {
    title: {
      projectName: shorten(val(d, "presProjectName") || val(d, "projectName") || m.presentation.defaultProjectName, LIMITS.projectName),
      tagline: shorten(val(d, "presTagline"), LIMITS.tagline),
      studentName: shorten(val(d, "presStudentName"), LIMITS.studentName),
    },
    problem: {
      problem: shorten(val(d, "bankingProblem") || chosenProblemText(d, m), LIMITS.problem),
      targetUser: shorten(val(d, "targetUser"), LIMITS.targetUser),
      whyItMatters: "",
    },
    solution: {
      solution: shorten(val(d, "solution"), LIMITS.solution),
      whyUseful: shorten(val(d, "whyUseful"), LIMITS.whyUseful),
    },
    features,
    howItWorks: {
      pages: pages.map((p) => shorten(p, LIMITS.page)),
      frontend: shorten(frontend, LIMITS.layer),
      api: shorten(api, LIMITS.layer),
      database: shorten(database, LIMITS.layer),
    },
    demo: { url, steps: demoSteps.map((s) => shorten(s, LIMITS.demoStep)) },
    ai: { chatgpt: [...g.chatgpt], codex },
  };
}

// ---------------------------------------------------------------------------
// Validation of edited content (runs on the server before saving)
// ---------------------------------------------------------------------------

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const strList = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, maxItems).map((x) => x.slice(0, maxLen)) : [];
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export function sanitizePresentationContent(value: unknown): PresentationContent | null {
  if (!value || typeof value !== "object") return null;
  const v = obj(value);
  const title = obj(v.title);
  const problem = obj(v.problem);
  const solution = obj(v.solution);
  const how = obj(v.howItWorks);
  const demo = obj(v.demo);
  const ai = obj(v.ai);
  const features = Array.isArray(v.features) ? v.features.slice(0, 3).map(obj) : [];
  while (features.length < 3) features.push({});
  return {
    title: {
      projectName: str(title.projectName, LIMITS.projectName),
      tagline: str(title.tagline, LIMITS.tagline),
      studentName: str(title.studentName, LIMITS.studentName),
    },
    problem: {
      problem: str(problem.problem, LIMITS.problem),
      targetUser: str(problem.targetUser, LIMITS.targetUser),
      whyItMatters: str(problem.whyItMatters, LIMITS.whyItMatters),
    },
    solution: { solution: str(solution.solution, LIMITS.solution), whyUseful: str(solution.whyUseful, LIMITS.whyUseful) },
    features: features.map((f) => ({
      name: str(f.name, LIMITS.featureName),
      description: str(f.description, LIMITS.featureDescription),
    })),
    howItWorks: {
      pages: strList(how.pages, LIMITS.maxPages, LIMITS.page),
      frontend: str(how.frontend, LIMITS.layer),
      api: str(how.api, LIMITS.layer),
      database: str(how.database, LIMITS.layer),
    },
    demo: { url: str(demo.url, 300), steps: strList(demo.steps, LIMITS.maxDemoSteps, LIMITS.demoStep) },
    ai: {
      chatgpt: strList(ai.chatgpt, LIMITS.maxAiBullets, LIMITS.aiBullet),
      codex: strList(ai.codex, LIMITS.maxAiBullets, LIMITS.aiBullet),
    },
  };
}

/**
 * The content used for the PPTX: the student's edited version when saved, otherwise generated.
 * Title names, tagline and the live URL always follow the latest saved preferences / launch step.
 */
export function effectiveContent(d: ProjectData, locale: Locale): PresentationContent {
  const generated = buildPresentationContent(d, locale);
  const saved = d.presContent ? sanitizePresentationContent(d.presContent) : null;
  if (!saved) return generated;
  return {
    ...saved,
    title: generated.title,
    demo: { ...saved.demo, url: generated.demo.url },
  };
}
