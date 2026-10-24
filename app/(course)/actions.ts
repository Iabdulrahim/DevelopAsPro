"use server";

import { redirect } from "next/navigation";
import { abpSubmitIssue } from "@/lib/abp/course";
import { logout } from "@/lib/auth";
import { adjacentSteps, findStep, stepHref, unitHref } from "@/lib/courses";
import { saveCourseProject, submitCourseProject } from "@/lib/course-projects";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { computeProgress } from "@/lib/progress";
import { isValidProjectUrl } from "@/lib/validation";

export type SaveResult =
  | { ok: true; savedAt: string; nextHref?: string }
  | { ok: false; code: "auth" | "locked" | "validation" | "server" | "forbidden"; error: string }
  | { ok: false; code: "confirm"; warning: string };

/**
 * Saves the values of one step (autosave, Save, or Save & Continue) in one course.
 * - The student must be signed in and actively enrolled in the course; the step must belong to it.
 * - Only the keys declared by the step are written (course-specific sanitiser).
 * - complete=true validates the step, may ask for confirmation, and marks it complete.
 * Messages are returned in the student's current interface language.
 */
export async function saveStepAction(input: {
  courseId: string;
  stepId: string;
  values: Record<string, unknown>;
  complete: boolean;
  confirmed?: boolean;
}): Promise<SaveResult> {
  const { m } = await getI18n();
  try {
    const state = await courseStateForAction(String(input?.courseId ?? ""));
    if (!state.ok) return state.code === "auth" ? { ok: false, code: "auth", error: m.actions.expired } : { ok: false, code: "forbidden", error: m.actions.forbidden };
    const { user, course, project, progress } = state;

    const step = findStep(String(input.stepId ?? ""));
    if (!step || step.course !== course.id) return { ok: false, code: "validation", error: m.actions.unknownStep };
    if (!progress.steps[step.id]?.accessible) return { ok: false, code: "locked", error: m.actions.locked };

    const patch = course.sanitize(step.fields, input.values && typeof input.values === "object" ? input.values : {});
    const merged = { ...project.data, ...patch };
    if (input.complete && step.check) {
      const check = step.check(merged, m);
      if (check?.blocking) return { ok: false, code: "validation", error: check.blocking };
      if (check?.warning && !input.confirmed) return { ok: false, code: "confirm", warning: check.warning };
    }

    const url = typeof merged[course.liveUrlField] === "string" ? String(merged[course.liveUrlField]).trim() : "";
    const nextStep = adjacentSteps(step).next;
    // current_session / current_step mirror the dashboard: the first step that is not completed yet.
    const completedAfter = input.complete ? { ...project.completed, [step.id]: "now" } : project.completed;
    const current = computeProgress(course.id, completedAfter).currentStep;
    const saved = await saveCourseProject(user.id, course.id, patch, {
      completeStepId: input.complete ? step.id : undefined,
      currentSession: current?.session ?? course.units[course.units.length - 1],
      currentStep: current?.id ?? "done",
      finalProjectUrl: step.fields.includes(course.liveUrlField) && isValidProjectUrl(url) ? url : undefined,
    });

    // Finishing the last step of a session/workshop shows its completion view first.
    const nextHref = nextStep && nextStep.session === step.session ? stepHref(nextStep) : `${unitHref(course.id, step.session)}?complete=1`;
    return { ok: true, savedAt: saved.updatedAt, nextHref: input.complete ? nextHref : undefined };
  } catch (err) {
    console.error("[saveStepAction] failed", { courseId: input?.courseId, stepId: input?.stepId }, err);
    return { ok: false, code: "server", error: m.actions.server };
  }
}

export async function submitProjectAction(courseId: string): Promise<SaveResult> {
  const { m } = await getI18n();
  try {
    const state = await courseStateForAction(String(courseId ?? ""));
    if (!state.ok) return state.code === "auth" ? { ok: false, code: "auth", error: m.actions.expired } : { ok: false, code: "forbidden", error: m.actions.forbidden };
    const { user, course, project, progress } = state;
    if (!progress.steps[course.submitStepId]?.accessible) return { ok: false, code: "locked", error: m.actions.submitLocked };
    if (course.id === "abp") {
      const issue = abpSubmitIssue(project.data, m);
      if (issue) return { ok: false, code: "validation", error: issue };
    }
    const saved = await submitCourseProject(user.id, course.id, course.submitStepId);
    return { ok: true, savedAt: saved.submittedAt ?? saved.updatedAt };
  } catch (err) {
    console.error("[submitProjectAction] failed", { courseId }, err);
    return { ok: false, code: "server", error: m.actions.server };
  }
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/login");
}
