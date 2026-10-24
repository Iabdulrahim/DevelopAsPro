import "server-only";
import { cache } from "react";
import { COURSE_IDS, type CourseId } from "./courses";
import { db } from "./db";

/**
 * Course enrollments (course_enrollments). Only ACTIVE enrollments open a course.
 * Removing an enrollment sets active = false — it never deletes the student's project data.
 */

/** The user's active courses, in registry order. Cached per request. */
export const getActiveCourses = cache(async (userId: number): Promise<CourseId[]> => {
  const rows = await db()<{ course_id: string }[]>`
    SELECT course_id FROM course_enrollments WHERE user_id = ${userId} AND active`;
  const ids = new Set(rows.map((r) => r.course_id));
  return COURSE_IDS.filter((c) => ids.has(c));
});
