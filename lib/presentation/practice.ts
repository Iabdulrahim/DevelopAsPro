/**
 * Personalised practice guide and likely judge questions for THIS student's project,
 * in the active language (text templates live in messages/*.ts → presentation.practice).
 * Pure module.
 */
import type { Locale } from "../i18n/config";
import { getMessages } from "../i18n/messages";
import { val, type ProjectData } from "../project-data";
import { effectiveContent, highlightIndex, phrase, projectTables, shorten } from "./content";

export type PracticeItem = { title: string; detail: string };
export type JudgeQuestion = { question: string; hint: string };

function tableList(d: ProjectData, locale: Locale, max: number): string {
  return projectTables(d)
    .slice(0, max)
    .join(locale === "ar" ? "، " : ", ");
}

export function practiceGuide(d: ProjectData, locale: Locale): PracticeItem[] {
  const p = getMessages(locale).presentation.practice;
  const t = p.items;
  const c = effectiveContent(d, locale);
  const hi = c.features[highlightIndex(d)];
  return [
    { title: t.introduce, detail: p.intro(c.title.studentName, c.title.projectName, c.title.tagline) },
    { title: t.problem, detail: shorten(c.problem.problem, 160) || t.problemFallback },
    { title: t.user, detail: shorten(c.problem.targetUser, 140) || t.userFallback },
    { title: t.solution, detail: shorten(c.solution.solution, 160) || t.solutionFallback },
    { title: t.demo, detail: t.demoDetail(hi.name, c.demo.url) },
    { title: t.stack, detail: t.stackDetail(tableList(d, locale, 3)) },
    { title: t.chatgpt, detail: t.chatgptDetail },
    { title: t.codex, detail: t.codexDetail },
    { title: t.close, detail: shorten(c.solution.whyUseful, 160) || t.closeFallback },
  ];
}

export function judgeQuestions(d: ProjectData, locale: Locale): JudgeQuestion[] {
  const p = getMessages(locale).presentation.practice;
  const q = p.questions;
  const c = effectiveContent(d, locale);
  const hi = c.features[highlightIndex(d)];
  const first = c.features[0];
  const target = phrase(val(d, "targetUser") || p.yourUsers, 60);
  const improvement = val(d, "peerImprovement") || val(d, "finalImprovement");
  return [
    { question: q.why, hint: q.whyHint(c.problem.problem ? phrase(c.problem.problem, 90) : "", target) },
    { question: q.feature(phrase(hi.name, 50), target), hint: q.featureHint(hi.description ? shorten(hi.description, 110) : "") },
    { question: q.data, hint: q.dataHint(tableList(d, locale, 4)) },
    { question: q.flow(phrase(first.name, 50)), hint: q.flowHint },
    { question: q.ai, hint: q.aiHint },
    { question: q.more, hint: q.moreHint(improvement ? shorten(improvement, 110) : "") },
  ];
}
