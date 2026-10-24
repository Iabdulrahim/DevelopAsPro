/**
 * Who may open what — pure rules (unit-tested). The server enforces them in lib/course-state.ts,
 * app/(course)/actions.ts, app/admin/actions.ts and every route handler.
 */
import { isCourseId, type CourseId } from "./steps";

export const ROLES = ["student", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const isAdmin = (user: { role: string } | null | undefined): boolean => user?.role === "admin";

/** Where a user lands after login / on /dashboard. */
export function landingPath(user: { role: string }, courses: readonly CourseId[]): string {
  if (isAdmin(user)) return "/admin";
  if (courses.length === 1) return `/courses/${courses[0]}`;
  return "/courses"; // several courses → My Courses; none → friendly "no course yet" message
}

export type CourseAccess = { ok: true; course: CourseId } | { ok: false; reason: "unknown" | "admin" | "not-enrolled" };

/** A student may open a course only when it exists and they hold an ACTIVE enrollment in it. */
export function courseAccess(user: { role: string }, courseParam: string, enrolled: readonly CourseId[]): CourseAccess {
  if (!isCourseId(courseParam)) return { ok: false, reason: "unknown" };
  if (isAdmin(user)) return { ok: false, reason: "admin" };
  if (!enrolled.includes(courseParam)) return { ok: false, reason: "not-enrolled" };
  return { ok: true, course: courseParam };
}
