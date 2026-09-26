"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, logout } from "@/lib/auth";
import { adjacentSteps, getStepById, stepHref } from "@/lib/course";
import { getI18n } from "@/lib/i18n/server";
import { getProject, saveProject, submitProject } from "@/lib/project";
import { sanitizePatch, val } from "@/lib/project-data";
import { computeProgress, lockModeFromEnv } from "@/lib/progress";
import { sanitizePresentationContent } from "@/lib/presentation/content";
import { isValidProjectUrl, normaliseProjectUrl } from "@/lib/validation";

export type SaveResult =
  | { ok: true; savedAt: string; nextHref?: string }
  | { ok: false; code: "auth" | "locked" | "validation" | "server"; error: string }
  | { ok: false; code: "confirm"; warning: string };

/**
 * Saves the values of one step (autosave, Save, or Save & Continue).
 * - Only the keys declared by the step are written.
 * - complete=true validates the step, may ask for confirmation, and marks it complete.
 * Messages are returned in the student's current interface language.
 */
export async function saveStepAction(input: {
  stepId: string;
  values: Record<string, unknown>;
  complete: boolean;
  confirmed?: boolean;
}): Promise<SaveResult> {
  const { m } = await getI18n();
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, code: "auth", error: m.actions.expired };

    const step = getStepById(input.stepId);
    if (!step) return { ok: false, code: "validation", error: m.actions.unknownStep };

    const project = await getProject(user.id);
    const progress = computeProgress(project.completed, lockModeFromEnv());
    if (!progress.steps[step.id]?.accessible) return { ok: false, code: "locked", error: m.actions.locked };

    const patch = sanitizePatch(step.fields, input.values ?? {}, sanitizePresentationContent);
    if (typeof patch.vercelUrl === "string") patch.vercelUrl = normaliseProjectUrl(patch.vercelUrl);

    const merged = { ...project.data, ...patch };
    if (input.complete && step.check) {
      const check = step.check(merged, m);
      if (check?.blocking) return { ok: false, code: "validation", error: check.blocking };
      if (check?.warning && !input.confirmed) return { ok: false, code: "confirm", warning: check.warning };
    }

    const url = val(merged, "vercelUrl");
    const nextStep = adjacentSteps(step.id).next;
    // current_session / current_step mirror the dashboard: the first step that is not completed yet.
    const completedAfter = input.complete ? { ...project.completed, [step.id]: "now" } : project.completed;
    const current = computeProgress(completedAfter).currentStep;
    const saved = await saveProject(user.id, patch, {
      completeStepId: input.complete ? step.id : undefined,
      currentSession: current?.session ?? 4,
      currentStep: current?.id ?? "done",
      finalProjectUrl: step.fields.includes("vercelUrl") && isValidProjectUrl(url) ? url : undefined,
    });

    // Finishing the last step of a session shows the session's completion view first.
    const nextHref =
      nextStep && nextStep.session === step.session ? stepHref(nextStep) : `/session/${step.session}?complete=1`;
    return { ok: true, savedAt: saved.updatedAt, nextHref: input.complete ? nextHref : undefined };
  } catch (err) {
    console.error("[saveStepAction] failed", { stepId: input?.stepId }, err);
    return { ok: false, code: "server", error: m.actions.server };
  }
}

export async function submitProjectAction(): Promise<SaveResult> {
  const { m } = await getI18n();
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, code: "auth", error: m.actions.expired };
    const project = await getProject(user.id);
    const progress = computeProgress(project.completed, lockModeFromEnv());
    if (!progress.steps["s4-submit"]?.accessible) return { ok: false, code: "locked", error: m.actions.submitLocked };
    const saved = await submitProject(user.id, "s4-submit");
    return { ok: true, savedAt: saved.submittedAt ?? saved.updatedAt };
  } catch (err) {
    console.error("[submitProjectAction] failed", err);
    return { ok: false, code: "server", error: m.actions.server };
  }
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/login");
}
