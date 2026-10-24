/**
 * Shared step / course types used by every course definition (lib/course.ts for QIIB,
 * lib/abp/course.ts for ABP) and by the course registry (lib/courses.ts).
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";

export const COURSE_IDS = ["qiib", "abp"] as const;
export type CourseId = (typeof COURSE_IDS)[number];

export function isCourseId(value: unknown): value is CourseId {
  return typeof value === "string" && (COURSE_IDS as readonly string[]).includes(value);
}

/** blocking = cannot complete; warning = student must confirm before continuing */
export type StepCheck = { blocking?: string; warning?: string } | null;

export type StepDef<K extends string = string, D = Record<string, unknown>> = {
  /** Unique across ALL courses (QIIB ids start with "s1-"…"s4-", ABP ids with "abp-"). */
  id: string;
  course: CourseId;
  /** Session (QIIB) or workshop (ABP) number, starting at 1. */
  session: number;
  slug: string;
  /** Display number, e.g. "2.2" */
  label: string;
  /** The ONLY project keys this step may write. */
  fields: readonly K[];
  /** Method syntax on purpose: lets course-specific data types share one registry. */
  check?(d: D, m: Messages): StepCheck;
  /** Completed through its own button (e.g. Submit) instead of “Save & Continue”. */
  ownCompletion?: boolean;
};

export type ChecklistItem = { id: string; label: string };
