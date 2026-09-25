import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { ProjectData } from "./project-data";
import type { CompletedSteps } from "./progress";

/**
 * Student project persistence. Every function is scoped by user_id —
 * a student can only ever read or write their own row.
 */

export type ProjectRecord = {
  data: ProjectData;
  completed: CompletedSteps;
  finalProjectUrl: string | null;
  submittedAt: string | null;
  updatedAt: string;
  createdAt: string;
};

type Row = {
  project_data: ProjectData;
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

/** Loads (creating on first visit) the student's single project. Cached per request. */
export const getProject = cache(async (userId: number): Promise<ProjectRecord> => {
  const sql = db();
  await sql`INSERT INTO student_projects (user_id) VALUES (${userId}) ON CONFLICT (user_id) DO NOTHING`;
  const [row] = await sql<Row[]>`
    SELECT project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at
    FROM student_projects WHERE user_id = ${userId}`;
  return toRecord(row);
});

type SaveOptions = {
  completeStepId?: string;
  currentSession?: number;
  currentStep?: string;
  finalProjectUrl?: string;
};

/**
 * Merges `patch` into project_data (top-level keys only, so steps never overwrite each other),
 * optionally marking a step complete. Returns the updated record.
 */
export async function saveProject(userId: number, patch: ProjectData, opts: SaveOptions = {}): Promise<ProjectRecord> {
  const sql = db();
  const completedPatch = opts.completeStepId ? { [opts.completeStepId]: new Date().toISOString() } : {};
  const [row] = await sql<Row[]>`
    INSERT INTO student_projects (user_id, project_data, completed_steps)
    VALUES (${userId}, ${sql.json(patch)}, ${sql.json(completedPatch)})
    ON CONFLICT (user_id) DO UPDATE SET
      project_data      = student_projects.project_data || EXCLUDED.project_data,
      completed_steps   = student_projects.completed_steps || EXCLUDED.completed_steps,
      current_session   = COALESCE(${opts.currentSession ?? null}::int, student_projects.current_session),
      current_step      = COALESCE(${opts.currentStep ?? null}::text, student_projects.current_step),
      final_project_url = COALESCE(${opts.finalProjectUrl ?? null}::text, student_projects.final_project_url),
      updated_at        = now()
    RETURNING project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at`;
  return toRecord(row);
}

/** Records the final submission. Submitting again simply refreshes the timestamp. */
export async function submitProject(userId: number, stepId: string): Promise<ProjectRecord> {
  const sql = db();
  const now = new Date();
  const [row] = await sql<Row[]>`
    UPDATE student_projects SET
      submitted_at    = ${now},
      updated_at      = ${now},
      completed       = true,
      completed_steps = completed_steps || ${sql.json({ [stepId]: now.toISOString() })}
    WHERE user_id = ${userId}
    RETURNING project_data, completed_steps, final_project_url, submitted_at, updated_at, created_at`;
  return toRecord(row);
}

/** True when the student changed anything after their last submission. */
export function updatedAfterSubmission(p: ProjectRecord): boolean {
  return Boolean(p.submittedAt && new Date(p.updatedAt).getTime() > new Date(p.submittedAt).getTime() + 1000);
}
