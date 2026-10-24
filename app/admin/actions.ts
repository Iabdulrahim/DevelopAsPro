"use server";

import { ACCOUNT_RULES, normaliseUsername, passwordError, validateBulkRows, type AccountRow } from "@/lib/admin/accounts";
import { createStudents, enrollByUsername, resetStudentPassword, setEnrollment, setStudentActive } from "@/lib/admin/queries";
import { getAdminUser } from "@/lib/auth";
import { courseName, isCourseId } from "@/lib/courses";
import { getI18n } from "@/lib/i18n/server";

/**
 * Admin server actions. EVERY action re-checks the admin role on the server — the admin UI being
 * hidden from students is not the protection. Messages are returned in the admin's language.
 */

export type AdminResult = { ok: true; message: string } | { ok: false; error: string };
export type BulkResult = { ok: true; created: number; message: string } | { ok: false; error: string; rowErrors?: Record<number, string> };

const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

export async function createStudentsAction(courseParam: string, rows: AccountRow[]): Promise<BulkResult> {
  const { m } = await getI18n();
  const t = m.admin;
  try {
    if (!(await getAdminUser())) return { ok: false, error: t.errors.forbidden };
    if (!isCourseId(courseParam)) return { ok: false, error: t.errors.unknownCourse };
    if (!Array.isArray(rows)) return { ok: false, error: t.bulk.nothing };

    const v = validateBulkRows(rows.slice(0, 1000));
    if (v.tooMany) return { ok: false, error: t.bulk.tooMany(ACCOUNT_RULES.maxRows) };
    const rowErrors: Record<number, string> = {};
    for (const [row, code] of Object.entries(v.errors)) rowErrors[Number(row)] = t.bulk.errors[code];
    if (Object.keys(rowErrors).length) return { ok: false, error: t.bulk.fixErrors, rowErrors };
    if (!v.accounts.length) return { ok: false, error: t.bulk.nothing };

    const res = await createStudents(courseParam, v.accounts);
    if (!res.ok) {
      for (const a of v.accounts) if (res.existing.includes(a.username)) rowErrors[a.row] = t.bulk.errors.exists;
      return { ok: false, error: t.bulk.fixErrors, rowErrors };
    }
    return { ok: true, created: res.created, message: t.bulk.created(res.created, courseName(courseParam, m).name) };
  } catch (err) {
    // A username created at the same moment by someone else violates the UNIQUE constraint → nothing was created.
    if ((err as { code?: string })?.code === "23505") return { ok: false, error: t.bulk.raceExists };
    console.error("[admin] createStudents failed", { course: courseParam }, err);
    return { ok: false, error: t.errors.server };
  }
}

export async function enrollExistingAction(courseParam: string, usernameRaw: string): Promise<AdminResult> {
  const { m } = await getI18n();
  const t = m.admin;
  try {
    if (!(await getAdminUser())) return { ok: false, error: t.errors.forbidden };
    if (!isCourseId(courseParam)) return { ok: false, error: t.errors.unknownCourse };
    const username = normaliseUsername(String(usernameRaw ?? "")).slice(0, 80);
    if (!username) return { ok: false, error: t.bulk.errors.usernameMissing };
    const res = await enrollByUsername(courseParam, username);
    if (!res.ok) return { ok: false, error: res.error === "notFound" ? t.errors.userNotFound(username) : t.errors.alreadyEnrolled(username) };
    return { ok: true, message: t.course.assigned(username, courseName(courseParam, m).name) };
  } catch (err) {
    console.error("[admin] enrollExisting failed", { course: courseParam }, err);
    return { ok: false, error: t.errors.server };
  }
}

export async function setEnrollmentAction(userId: number, courseParam: string, active: boolean): Promise<AdminResult> {
  const { m } = await getI18n();
  const t = m.admin;
  try {
    if (!(await getAdminUser())) return { ok: false, error: t.errors.forbidden };
    if (!isCourseId(courseParam) || !isId(userId)) return { ok: false, error: t.errors.notFound };
    if (!(await setEnrollment(userId, courseParam, Boolean(active)))) return { ok: false, error: t.errors.notFound };
    const course = courseName(courseParam, m).name;
    return { ok: true, message: active ? t.student.enrolledIn(course) : t.student.removedFrom(course) };
  } catch (err) {
    console.error("[admin] setEnrollment failed", { userId, course: courseParam }, err);
    return { ok: false, error: t.errors.server };
  }
}

export async function resetPasswordAction(userId: number, password: string): Promise<AdminResult> {
  const { m } = await getI18n();
  const t = m.admin;
  try {
    if (!(await getAdminUser())) return { ok: false, error: t.errors.forbidden };
    if (!isId(userId)) return { ok: false, error: t.errors.notFound };
    const error = passwordError(String(password ?? ""));
    if (error) return { ok: false, error: t.bulk.errors[error] };
    if (!(await resetStudentPassword(userId, password))) return { ok: false, error: t.errors.notFound };
    return { ok: true, message: t.student.password.done };
  } catch (err) {
    console.error("[admin] resetPassword failed", { userId }, err);
    return { ok: false, error: t.errors.server };
  }
}

export async function setStudentActiveAction(userId: number, active: boolean): Promise<AdminResult> {
  const { m } = await getI18n();
  const t = m.admin;
  try {
    if (!(await getAdminUser())) return { ok: false, error: t.errors.forbidden };
    if (!isId(userId)) return { ok: false, error: t.errors.notFound };
    if (!(await setStudentActive(userId, Boolean(active)))) return { ok: false, error: t.errors.notFound };
    return { ok: true, message: active ? t.student.account.activated : t.student.account.deactivated };
  } catch (err) {
    console.error("[admin] setStudentActive failed", { userId }, err);
    return { ok: false, error: t.errors.server };
  }
}
