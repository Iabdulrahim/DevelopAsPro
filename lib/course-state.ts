import "server-only";
import { requireUser } from "./auth";
import { getProject } from "./project";
import { computeProgress, lockModeFromEnv } from "./progress";

/** Signed-in student + their project + derived progress, for server pages. */
export async function loadCourseState() {
  const user = await requireUser();
  const project = await getProject(user.id);
  const progress = computeProgress(project.completed, lockModeFromEnv());
  return { user, project, progress };
}
