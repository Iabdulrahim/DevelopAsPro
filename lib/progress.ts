/**
 * Course progress and locking — the ONLY place lock rules live. Progress is computed per course
 * from that course's own completed steps, so courses never affect each other.
 *
 * LOCK_MODE:
 *   "sequential" (default) — a step opens when every earlier step OF THE SAME COURSE is completed.
 *                            So Session/Workshop N+1 unlocks exactly when N is complete.
 *   "session"              — whole sessions/workshops unlock in order; steps inside an unlocked one are free.
 *   "open"                 — everything is open (useful if the instructor wants to jump around).
 * Override with the COURSE_LOCK_MODE environment variable (server-side).
 * Completed steps are ALWAYS accessible so students can review and edit them.
 */
import { COURSES, type CourseId } from "./courses";
import type { StepDef } from "./steps";

export type LockMode = "sequential" | "session" | "open";
export type CompletedSteps = Record<string, string>; // stepId -> ISO timestamp

export const DEFAULT_LOCK_MODE: LockMode = "sequential";

export function lockModeFromEnv(): LockMode {
  const v = process.env.COURSE_LOCK_MODE;
  return v === "session" || v === "open" || v === "sequential" ? v : DEFAULT_LOCK_MODE;
}

export type SessionStatus = "completed" | "in-progress" | "not-started" | "locked";

export type StepState = { step: StepDef; completed: boolean; accessible: boolean; current: boolean };

export type SessionProgress = {
  number: number;
  status: SessionStatus;
  unlocked: boolean;
  done: number;
  total: number;
  steps: StepState[];
};

export type CourseProgress = {
  course: CourseId;
  total: number;
  done: number;
  percent: number;
  currentStep: StepDef | null; // first incomplete step (null when everything is done)
  currentSession: number;
  completedSessions: number;
  sessions: SessionProgress[];
  steps: Record<string, StepState>;
};

export function computeProgress(course: CourseId, completed: CompletedSteps, mode: LockMode = DEFAULT_LOCK_MODE): CourseProgress {
  const { steps: STEPS, units } = COURSES[course];
  const isDone = (s: StepDef) => Boolean(completed[s.id]);
  const firstIncompleteIdx = STEPS.findIndex((s) => !isDone(s));
  const currentStep = firstIncompleteIdx === -1 ? null : STEPS[firstIncompleteIdx];

  const sessionComplete = (n: number) => STEPS.filter((s) => s.session === n).every(isDone);
  const sessionUnlockedBySession = (n: number) => units.filter((s) => s < n).every((s) => sessionComplete(s));

  const steps: Record<string, StepState> = {};
  STEPS.forEach((step, idx) => {
    const done = isDone(step);
    let accessible: boolean;
    if (mode === "open") accessible = true;
    else if (mode === "session") accessible = done || sessionUnlockedBySession(step.session);
    else accessible = done || firstIncompleteIdx === -1 || idx <= firstIncompleteIdx;
    steps[step.id] = { step, completed: done, accessible, current: currentStep?.id === step.id };
  });

  const sessions: SessionProgress[] = units.map((number) => {
    const list = STEPS.filter((s) => s.session === number).map((s) => steps[s.id]);
    const done = list.filter((s) => s.completed).length;
    const unlocked = list.some((s) => s.accessible);
    let status: SessionStatus;
    if (done === list.length) status = "completed";
    else if (!unlocked) status = "locked";
    else if (done > 0 || currentStep?.session === number) status = "in-progress";
    else status = "not-started";
    return { number, status, unlocked, done, total: list.length, steps: list };
  });

  const done = STEPS.filter(isDone).length;
  return {
    course,
    total: STEPS.length,
    done,
    percent: Math.round((done / STEPS.length) * 100),
    currentStep,
    currentSession: currentStep?.session ?? units[units.length - 1],
    completedSessions: sessions.filter((s) => s.status === "completed").length,
    sessions,
    steps,
  };
}
