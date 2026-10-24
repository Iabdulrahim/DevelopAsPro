/**
 * App Studio course registry — the single list of courses on the platform and the course-generic
 * helpers every page uses (hrefs, step lookup, display text). Each course keeps its own steps,
 * data model, sanitiser and storage; courses never share student project data.
 *
 *   qiib — QIIB Advanced · Banking Challenge (4 sessions, lib/course.ts, table student_projects)
 *   abp  — ABP · Build Your Own App          (5 workshops, lib/abp/course.ts, table course_projects)
 *
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { ABP_PRESENTATION_STEP, ABP_STEPS, ABP_SUBMIT_STEP, ABP_WORKSHOPS } from "./abp/course";
import { sanitizeAbpPatch } from "./abp/data";
import { SESSION_NUMBERS, STEPS as QIIB_STEPS } from "./course";
import { sanitizePresentationContent } from "./presentation/content";
import { sanitizePatch, type FieldKey } from "./project-data";
import { COURSE_IDS, isCourseId, type CourseId, type StepDef } from "./steps";
import { normaliseProjectUrl } from "./validation";

export { COURSE_IDS, isCourseId, type CourseId, type StepDef };

export type CourseDef = {
  id: CourseId;
  /** Session (QIIB) / workshop (ABP) numbers in order. */
  units: readonly number[];
  steps: readonly StepDef[];
  /** QIIB keeps its original one-project-per-student table; newer courses use course_projects. */
  storage: "student_projects" | "course_projects";
  submitStepId: string;
  presentationStepId: string;
  /** Project key holding the live URL (copied to final_project_url when valid). */
  liveUrlField: string;
  /** Keeps only the step's declared keys and coerces their values. */
  sanitize(fields: readonly string[], values: Record<string, unknown>): Record<string, unknown>;
};

export const COURSES: Record<CourseId, CourseDef> = {
  qiib: {
    id: "qiib",
    units: SESSION_NUMBERS,
    steps: QIIB_STEPS as readonly StepDef[],
    storage: "student_projects",
    submitStepId: "s4-submit",
    presentationStepId: "s4-generate-pptx",
    liveUrlField: "vercelUrl",
    sanitize(fields, values) {
      const patch = sanitizePatch(fields as readonly FieldKey[], values, sanitizePresentationContent);
      if (typeof patch.vercelUrl === "string") patch.vercelUrl = normaliseProjectUrl(patch.vercelUrl);
      return patch as Record<string, unknown>;
    },
  },
  abp: {
    id: "abp",
    units: ABP_WORKSHOPS,
    steps: ABP_STEPS as readonly StepDef[],
    storage: "course_projects",
    submitStepId: ABP_SUBMIT_STEP,
    presentationStepId: ABP_PRESENTATION_STEP,
    liveUrlField: "liveUrl",
    sanitize: sanitizeAbpPatch,
  },
};

export function getCourse(id: CourseId): CourseDef {
  return COURSES[id];
}

// ---------------------------------------------------------------------------
// Steps

/** Step ids are unique across courses, so a step id alone identifies its course. */
export function findStep(id: string): StepDef | undefined {
  for (const c of COURSE_IDS) {
    const step = COURSES[c].steps.find((s) => s.id === id);
    if (step) return step;
  }
  return undefined;
}

export function isUnit(course: CourseId, n: number): boolean {
  return COURSES[course].units.includes(n);
}

export function stepsForUnit(course: CourseId, n: number): StepDef[] {
  return COURSES[course].steps.filter((s) => s.session === n);
}

export function getStepBySlug(course: CourseId, unit: number, slug: string): StepDef | undefined {
  return COURSES[course].steps.find((s) => s.session === unit && s.slug === slug);
}

export function adjacentSteps(step: StepDef): { prev?: StepDef; next?: StepDef } {
  const steps = COURSES[step.course].steps;
  const i = steps.findIndex((s) => s.id === step.id);
  return { prev: i > 0 ? steps[i - 1] : undefined, next: i >= 0 ? steps[i + 1] : undefined };
}

// ---------------------------------------------------------------------------
// Links (old QIIB links /session/... redirect here — see next.config.ts)

export const courseHref = (course: CourseId) => `/courses/${course}`;
export const unitHref = (course: CourseId, n: number) => `/courses/${course}/session/${n}`;
export const stepHref = (step: Pick<StepDef, "course" | "session" | "slug">) => `/courses/${step.course}/session/${step.session}/${step.slug}`;

/** Link to a step by id (e.g. an "Edit" link from a later step). */
export function stepHrefById(id: string): string {
  const step = findStep(id);
  return step ? stepHref(step) : "/courses";
}

// ---------------------------------------------------------------------------
// Display text (all in messages/*.ts)

export type UnitText = { title: string; shortTitle: string; goal: string; flow: string[]; outcomes: string[] };
export type StepText = { title: string; summary: string; output: string };

export function unitText(course: CourseId, n: number, m: Messages): UnitText {
  return course === "qiib" ? m.course.sessions[n as 1 | 2 | 3 | 4] : m.abp.workshops[n as 1 | 2 | 3 | 4 | 5];
}

export function stepText(step: Pick<StepDef, "id" | "course">, m: Messages): StepText {
  const table = (step.course === "qiib" ? m.course.steps : m.abp.steps) as Record<string, StepText>;
  return table[step.id] ?? { title: step.id, summary: "", output: "" };
}

/** "Session 2" / "Workshop 2" (and their Arabic forms). */
export function unitLabel(course: CourseId, n: number, m: Messages): string {
  return m.units[course].label(n);
}

export function courseName(course: CourseId, m: Messages): Messages["courses"][CourseId] {
  return m.courses[course];
}
