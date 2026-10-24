/**
 * Builds the ABP presentation content automatically from the student's saved project
 * (Workshop 5 · Step 4). The student can edit it before downloading. Pure module.
 */
import { abpText, appFeatures, getIdea, getPages, getSchema, type AbpData } from "../abp/data";
import type { Locale } from "../i18n/config";
import { getMessages } from "../i18n/messages";
import { ABP_PRES_LIMITS as L, sanitizeAbpPresContent, type AbpPresContent } from "./abp-types";
import { shorten } from "./content";

export function buildAbpPresentation(d: AbpData, locale: Locale): AbpPresContent {
  const m = getMessages(locale).abp.presentation;
  const idea = getIdea(d);
  const tables = (getSchema(d)?.tables ?? []).map((t) => t.name).filter(Boolean);
  const sep = locale === "ar" ? "، " : ", ";
  return {
    title: {
      appName: shorten(abpText(d, "presAppName") || idea?.appName || m.defaultAppName, L.appName),
      tagline: shorten(abpText(d, "presTagline"), L.tagline),
      studentName: shorten(abpText(d, "presStudentName"), L.studentName),
    },
    problem: {
      problem: shorten(idea?.problem || abpText(d, "ideaProblem"), L.problem),
      audience: shorten(idea?.targetUsers || abpText(d, "ideaUsers"), L.audience),
    },
    solution: {
      solution: shorten(idea?.solution ?? "", L.solution),
      features: appFeatures(d)
        .slice(0, L.maxFeatures)
        .map((f) => shorten(f, L.feature)),
    },
    pages: getPages(d)
      .slice(0, L.maxPages)
      .map((p) => ({ name: shorten(p.name, L.pageName), purpose: shorten(p.purpose, L.pagePurpose) })),
    database: {
      summary: shorten(tables.length ? m.generated.database(tables.join(sep)) : m.generated.databaseEmpty, L.dbSummary),
      tables: tables.slice(0, L.maxTables).map((t) => t.slice(0, L.table)),
    },
    lessons: [...m.generated.lessons].slice(0, L.maxLessons),
  };
}

/**
 * The content used for the PPTX: the student's edited version when saved, otherwise generated.
 * Names and tagline always follow the latest preferences.
 */
export function effectiveAbpPresentation(d: AbpData, locale: Locale): AbpPresContent {
  const generated = buildAbpPresentation(d, locale);
  const saved = d.presContent ? sanitizeAbpPresContent(d.presContent) : null;
  return saved ? { ...saved, title: generated.title } : generated;
}
