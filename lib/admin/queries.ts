import "server-only";
import { COURSE_IDS, type CourseId } from "../courses";
import { db } from "../db";
import { hashPassword } from "../password";
import { computeProgress, lockModeFromEnv, type CompletedSteps } from "../progress";
import type { ValidAccount } from "./accounts";

/**
 * Admin-only SQL. Callers (app/admin/*) must have verified the admin role first.
 * Only role = 'student' accounts are listed or managed here.
 */

export type ProjectSummary = {
  done: number;
  total: number;
  percent: number;
  currentStepId: string | null;
  updatedAt: string | null;
  submittedAt: string | null;
  finalUrl: string | null;
  data: Record<string, unknown>;
};

type ProjectRow = {
  user_id: number;
  project_data: Record<string, unknown>;
  completed_steps: CompletedSteps;
  final_project_url: string | null;
  submitted_at: Date | null;
  updated_at: Date;
};

const iso = (d: Date | null) => (d ? new Date(d).toISOString() : null);

function summarise(course: CourseId, row: ProjectRow | undefined): ProjectSummary {
  const p = computeProgress(course, row?.completed_steps ?? {}, lockModeFromEnv());
  return {
    done: p.done,
    total: p.total,
    percent: p.percent,
    currentStepId: p.currentStep?.id ?? null,
    updatedAt: row ? iso(row.updated_at) : null,
    submittedAt: row ? iso(row.submitted_at) : null,
    finalUrl: row?.final_project_url ?? null,
    data: row?.project_data ?? {},
  };
}

/** Project rows of one course (optionally for some users only). Never creates rows. */
async function projectRows(course: CourseId, userIds?: number[]): Promise<Map<number, ProjectRow>> {
  const sql = db();
  const filter = userIds ? sql`AND user_id = ANY(${userIds})` : sql``;
  const rows =
    course === "qiib"
      ? await sql<ProjectRow[]>`
          SELECT user_id, project_data, completed_steps, final_project_url, submitted_at, updated_at
          FROM student_projects WHERE true ${filter}`
      : await sql<ProjectRow[]>`
          SELECT user_id, project_data, completed_steps, final_project_url, submitted_at, updated_at
          FROM course_projects WHERE course_id = ${course} ${filter}`;
  return new Map(rows.map((r) => [r.user_id, r]));
}

export type CourseStats = { course: CourseId; enrolled: number; started: number; submitted: number; avgPercent: number };

export async function adminOverview(): Promise<{ totalStudents: number; activeStudents: number; courses: CourseStats[] }> {
  const sql = db();
  const [counts] = await sql<{ total: number; active: number }[]>`
    SELECT count(*)::int AS total, count(*) FILTER (WHERE active)::int AS active FROM users WHERE role = 'student'`;
  const enrollments = await sql<{ user_id: number; course_id: string }[]>`
    SELECT e.user_id, e.course_id FROM course_enrollments e JOIN users u ON u.id = e.user_id
    WHERE e.active AND u.role = 'student'`;
  const courses: CourseStats[] = [];
  for (const course of COURSE_IDS) {
    const ids = enrollments.filter((e) => e.course_id === course).map((e) => e.user_id);
    const rows = await projectRows(course, ids);
    const summaries = ids.map((id) => summarise(course, rows.get(id)));
    courses.push({
      course,
      enrolled: ids.length,
      started: summaries.filter((s) => s.done > 0).length,
      submitted: summaries.filter((s) => s.submittedAt).length,
      avgPercent: summaries.length ? Math.round(summaries.reduce((t, s) => t + s.percent, 0) / summaries.length) : 0,
    });
  }
  return { totalStudents: counts.total, activeStudents: counts.active, courses };
}

export type RosterEntry = {
  id: number;
  username: string;
  displayName: string;
  accountActive: boolean;
  enrollmentActive: boolean;
  enrolledAt: string;
  project: ProjectSummary;
};

/** Everyone who is (or was) enrolled in a course, with their progress in THAT course. */
export async function courseRoster(course: CourseId): Promise<RosterEntry[]> {
  const sql = db();
  const people = await sql<{ id: number; username: string; display_name: string; active: boolean; enrollment_active: boolean; enrolled_at: Date }[]>`
    SELECT u.id, u.username, u.display_name, u.active, e.active AS enrollment_active, e.enrolled_at
    FROM course_enrollments e JOIN users u ON u.id = e.user_id
    WHERE e.course_id = ${course} AND u.role = 'student'
    ORDER BY u.username`;
  const rows = await projectRows(
    course,
    people.map((p) => p.id),
  );
  return people.map((p) => ({
    id: p.id,
    username: p.username,
    displayName: p.display_name,
    accountActive: p.active,
    enrollmentActive: p.enrollment_active,
    enrolledAt: new Date(p.enrolled_at).toISOString(),
    project: summarise(course, rows.get(p.id)),
  }));
}

export type StudentListEntry = {
  id: number;
  username: string;
  displayName: string;
  active: boolean;
  createdAt: string;
  courses: CourseId[];
};

export async function listStudents(search = ""): Promise<StudentListEntry[]> {
  const sql = db();
  const q = `%${search.trim().toLowerCase().replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
  const rows = await sql<{ id: number; username: string; display_name: string; active: boolean; created_at: Date; courses: string[] | null }[]>`
    SELECT u.id, u.username, u.display_name, u.active, u.created_at,
           array_agg(e.course_id ORDER BY e.course_id) FILTER (WHERE e.active) AS courses
    FROM users u LEFT JOIN course_enrollments e ON e.user_id = u.id
    WHERE u.role = 'student' AND (lower(u.username) LIKE ${q} OR lower(u.display_name) LIKE ${q})
    GROUP BY u.id ORDER BY u.username LIMIT 500`;
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    active: r.active,
    createdAt: new Date(r.created_at).toISOString(),
    courses: COURSE_IDS.filter((c) => r.courses?.includes(c)),
  }));
}

export type StudentDetail = {
  id: number;
  username: string;
  displayName: string;
  active: boolean;
  createdAt: string;
  enrollments: { course: CourseId; active: boolean; enrolledAt: string }[];
  projects: Partial<Record<CourseId, ProjectSummary>>;
};

export async function getStudent(id: number): Promise<StudentDetail | null> {
  const sql = db();
  const [u] = await sql<{ id: number; username: string; display_name: string; active: boolean; created_at: Date }[]>`
    SELECT id, username, display_name, active, created_at FROM users WHERE id = ${id} AND role = 'student'`;
  if (!u) return null;
  const enr = await sql<{ course_id: string; active: boolean; enrolled_at: Date }[]>`
    SELECT course_id, active, enrolled_at FROM course_enrollments WHERE user_id = ${id}`;
  const projects: Partial<Record<CourseId, ProjectSummary>> = {};
  for (const course of COURSE_IDS) {
    const row = (await projectRows(course, [id])).get(id);
    if (row || enr.some((e) => e.course_id === course)) projects[course] = summarise(course, row);
  }
  return {
    id: u.id,
    username: u.username,
    displayName: u.display_name,
    active: u.active,
    createdAt: new Date(u.created_at).toISOString(),
    enrollments: COURSE_IDS.flatMap((course) => {
      const e = enr.find((x) => x.course_id === course);
      return e ? [{ course, active: e.active, enrolledAt: new Date(e.enrolled_at).toISOString() }] : [];
    }),
    projects,
  };
}

// ---------------------------------------------------------------------------
// Writes

export type CreateResult = { ok: true; created: number } | { ok: false; existing: string[] };

/**
 * Creates every account and enrols it in `course` — all or nothing (one transaction).
 * If any username already exists, nothing is created and those usernames are returned.
 */
export async function createStudents(course: CourseId, accounts: ValidAccount[]): Promise<CreateResult> {
  const hashed = await Promise.all(accounts.map(async (a) => ({ ...a, hash: await hashPassword(a.password) })));
  return db().begin(async (tx) => {
    const usernames = accounts.map((a) => a.username);
    const existing = await tx<{ username: string }[]>`SELECT username FROM users WHERE username = ANY(${usernames})`;
    if (existing.length) return { ok: false as const, existing: existing.map((e) => e.username) };
    for (const a of hashed) {
      const [row] = await tx<{ id: number }[]>`
        INSERT INTO users (username, password_hash, display_name, role, active)
        VALUES (${a.username}, ${a.hash}, ${a.displayName}, 'student', true)
        RETURNING id`;
      await tx`INSERT INTO course_enrollments (user_id, course_id) VALUES (${row.id}, ${course})`;
    }
    return { ok: true as const, created: hashed.length };
  });
}

export type EnrollResult = { ok: true; userId: number } | { ok: false; error: "notFound" | "alreadyEnrolled" };

export async function enrollByUsername(course: CourseId, username: string): Promise<EnrollResult> {
  const sql = db();
  const [u] = await sql<{ id: number }[]>`SELECT id FROM users WHERE username = ${username} AND role = 'student'`;
  if (!u) return { ok: false, error: "notFound" };
  const [e] = await sql<{ active: boolean }[]>`SELECT active FROM course_enrollments WHERE user_id = ${u.id} AND course_id = ${course}`;
  if (e?.active) return { ok: false, error: "alreadyEnrolled" };
  await setEnrollment(u.id, course, true);
  return { ok: true, userId: u.id };
}

/** Adds or removes (active=false) an enrollment. Project data is never deleted. */
export async function setEnrollment(userId: number, course: CourseId, active: boolean): Promise<boolean> {
  const rows = await db()<{ user_id: number }[]>`
    INSERT INTO course_enrollments (user_id, course_id, active)
    SELECT id, ${course}, ${active} FROM users WHERE id = ${userId} AND role = 'student'
    ON CONFLICT (user_id, course_id) DO UPDATE SET active = EXCLUDED.active, updated_at = now()
    RETURNING user_id`;
  return rows.length > 0;
}

/** Sets a new password and signs the student out everywhere. Old passwords are never readable. */
export async function resetStudentPassword(userId: number, password: string): Promise<boolean> {
  const hash = await hashPassword(password);
  return db().begin(async (tx) => {
    const rows = await tx`UPDATE users SET password_hash = ${hash} WHERE id = ${userId} AND role = 'student' RETURNING id`;
    if (!rows.length) return false;
    await tx`DELETE FROM auth_sessions WHERE user_id = ${userId}`;
    return true;
  });
}

/** Deactivated students cannot log in (and are signed out). Their work is kept. */
export async function setStudentActive(userId: number, active: boolean): Promise<boolean> {
  return db().begin(async (tx) => {
    const rows = await tx`UPDATE users SET active = ${active} WHERE id = ${userId} AND role = 'student' RETURNING id`;
    if (!rows.length) return false;
    if (!active) await tx`DELETE FROM auth_sessions WHERE user_id = ${userId}`;
    return true;
  });
}
