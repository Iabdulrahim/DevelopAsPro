import "server-only";
import { notFound, redirect } from "next/navigation";
import { courseAccess } from "./access";
import { getCurrentUser, requireUser, type User } from "./auth";
import { getCourse, type CourseDef } from "./courses";
import { getCourseProject, type ProjectRecord } from "./course-projects";
import { getActiveCourses } from "./enrollments";
import { computeProgress, lockModeFromEnv, type CourseProgress } from "./progress";

/**
 * Signed-in student + one enrolled course + their project in that course + derived progress,
 * for server pages. Unknown course → 404; admin → /admin; not enrolled → My Courses with a notice.
 */
export async function loadCourseState(courseParam: string) {
  const user = await requireUser();
  const access = courseAccess(user, courseParam, await getActiveCourses(user.id));
  if (!access.ok) {
    if (access.reason === "unknown") notFound();
    if (access.reason === "admin") redirect("/admin");
    redirect(`/courses?denied=${encodeURIComponent(courseParam)}`);
  }
  const course = getCourse(access.course);
  const project = await getCourseProject(user.id, course.id);
  const progress = computeProgress(course.id, project.completed, lockModeFromEnv());
  return { user, course, project, progress };
}

export type ActionCourseState =
  | { ok: true; user: User; course: CourseDef; project: ProjectRecord; progress: CourseProgress }
  | { ok: false; code: "auth" | "forbidden" };

/**
 * The same checks as loadCourseState for server actions and route handlers — returns an error code
 * instead of redirecting. "forbidden" = unknown course, admin, or not enrolled.
 */
export async function courseStateForAction(courseParam: string): Promise<ActionCourseState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, code: "auth" };
  const access = courseAccess(user, courseParam, await getActiveCourses(user.id));
  if (!access.ok) return { ok: false, code: "forbidden" };
  const course = getCourse(access.course);
  const project = await getCourseProject(user.id, course.id);
  const progress = computeProgress(course.id, project.completed, lockModeFromEnv());
  return { ok: true, user, course, project, progress };
}
