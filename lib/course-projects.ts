import "server-only";
import { cache } from "react";
import type { CourseId } from "./courses";
import { db } from "./db";
import type { CompletedSteps } from "./progress";
import { getProject, saveProject, submitProject } from "./project";
import type { ProjectData } from "./project-data";

/**
 * Course-aware project persistence. Every function is scoped by (user_id, course_id) — a student
 * can only ever read or write their own project of one course.
 *
 *   qiib → the original student_projects table (one row per student; untouched schema and data)
 *   abp  → course_projects, UNIQUE (user_id, course_id)
 */

export type ProjectRecord = {
  data: Record<string, unknown>;
  completed: CompletedSteps;
  finalProjectUrl: string | null;
  submittedAt: string | null;
  updatedAt: string;
  createdAt: string;
};

type Row = {
  project_data: Record<string, unknown>;
  completed_steps: CompletedSteps;
  final_project_url: string | null;
  submitted_at: Date | null;
  updated_at: Date;
  created_at: Date;
};

function toRecord(row: Row): ProjectRecord {
  return {
    data: row.project_data ?? {},
    completed: row.completed_steps ?? {},
    finalProjectUrl: row.final_project_url,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    updatedAt: new Date(row.updated_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

/** Loads (creating on first visit) the student's project for one course. Cached per request. */
export const getCourseProject = cache(async (userId: number, course: CourseId): Promise<ProjectRecord> => {
  if (course === "qiib") return getProject(userId);
  const sql = db();
  await sql`INSERT INTO course_projects (user_id, course_id) VALUES (${userId}, ${course}) ON CONFLICT (user_id, course_id) DO NOTHING`;
  const [row] = await sql<Row[]>`
    SELECT project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at
    FROM course_projects WHERE user_id = ${userId} AND course_id = ${course}`;
  return toRecord(row);
});

export type SaveOptions = {
  completeStepId?: string;
  currentSession?: number;
  currentStep?: string;
  finalProjectUrl?: string;
};

/**
 * Merges `patch` into project_data (top-level keys only, so steps never overwrite each other),
 * optionally marking a step complete. Returns the updated record.
 */
export async function saveCourseProject(userId: number, course: CourseId, patch: Record<string, unknown>, opts: SaveOptions = {}): Promise<ProjectRecord> {
  if (course === "qiib") return saveProject(userId, patch as ProjectData, opts);
  const sql = db();
  const completedPatch = opts.completeStepId ? { [opts.completeStepId]: new Date().toISOString() } : {};
  const [row] = await sql<Row[]>`
    INSERT INTO course_projects (user_id, course_id, project_data, completed_steps)
    VALUES (${userId}, ${course}, ${sql.json(patch as never)}, ${sql.json(completedPatch)})
    ON CONFLICT (user_id, course_id) DO UPDATE SET
      project_data      = course_projects.project_data || EXCLUDED.project_data,
      completed_steps   = course_projects.completed_steps || EXCLUDED.completed_steps,
      current_session   = COALESCE(${opts.currentSession ?? null}::int, course_projects.current_session),
      current_step      = COALESCE(${opts.currentStep ?? null}::text, course_projects.current_step),
      final_project_url = COALESCE(${opts.finalProjectUrl ?? null}::text, course_projects.final_project_url),
      updated_at        = now()
    RETURNING project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at`;
  return toRecord(row);
}

/** Records the final submission. Submitting again simply refreshes the timestamp. */
export async function submitCourseProject(userId: number, course: CourseId, stepId: string): Promise<ProjectRecord> {
  if (course === "qiib") return submitProject(userId, stepId);
  const sql = db();
  const now = new Date();
  const [row] = await sql<Row[]>`
    UPDATE course_projects SET
      submitted_at    = ${now},
      updated_at      = ${now},
      completed       = true,
      completed_steps = completed_steps || ${sql.json({ [stepId]: now.toISOString() })}
    WHERE user_id = ${userId} AND course_id = ${course}
    RETURNING project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at`;
  return toRecord(row);
}

/** True when the student changed anything after their last submission. */
export function updatedAfterSubmission(p: Pick<ProjectRecord, "submittedAt" | "updatedAt">): boolean {
  return Boolean(p.submittedAt && new Date(p.updatedAt).getTime() > new Date(p.submittedAt).getTime() + 1000);
}
