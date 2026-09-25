/**
 * Course progress and locking — the ONLY place lock rules live.
 *
 * LOCK_MODE:
 *   "sequential" (default) — a step opens when every earlier step is completed.
 *                            So Session N+1 unlocks exactly when Session N is complete.
 *   "session"              — whole sessions unlock in order; steps inside an unlocked session are free.
 *   "open"                 — everything is open (useful if the instructor wants to jump around).
 * Override with the COURSE_LOCK_MODE environment variable (server-side).
 * Completed steps are ALWAYS accessible so students can review and edit them.
 */
import { SESSIONS, STEPS, type SessionNumber, type StepDef } from "./course";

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
  number: SessionNumber;
  status: SessionStatus;
  unlocked: boolean;
  done: number;
  total: number;
  steps: StepState[];
};

export type CourseProgress = {
  total: number;
  done: number;
  percent: number;
  currentStep: StepDef | null; // first incomplete step (null when everything is done)
  currentSession: SessionNumber;
  completedSessions: number;
  sessions: SessionProgress[];
  steps: Record<string, StepState>;
};

export function computeProgress(completed: CompletedSteps, mode: LockMode = DEFAULT_LOCK_MODE): CourseProgress {
  const isDone = (s: StepDef) => Boolean(completed[s.id]);
  const firstIncompleteIdx = STEPS.findIndex((s) => !isDone(s));
  const currentStep = firstIncompleteIdx === -1 ? null : STEPS[firstIncompleteIdx];

  const sessionComplete = (n: number) => STEPS.filter((s) => s.session === n).every(isDone);
  const sessionUnlockedBySession = (n: number) => SESSIONS.filter((s) => s.number < n).every((s) => sessionComplete(s.number));

  const steps: Record<string, StepState> = {};
  STEPS.forEach((step, idx) => {
    const done = isDone(step);
    let accessible: boolean;
    if (mode === "open") accessible = true;
    else if (mode === "session") accessible = done || sessionUnlockedBySession(step.session);
    else accessible = done || firstIncompleteIdx === -1 || idx <= firstIncompleteIdx;
    steps[step.id] = { step, completed: done, accessible, current: currentStep?.id === step.id };
  });

  const sessions: SessionProgress[] = SESSIONS.map((session) => {
    const list = STEPS.filter((s) => s.session === session.number).map((s) => steps[s.id]);
    const done = list.filter((s) => s.completed).length;
    const unlocked = list.some((s) => s.accessible);
    let status: SessionStatus;
    if (done === list.length) status = "completed";
    else if (!unlocked) status = "locked";
    else if (done > 0 || currentStep?.session === session.number) status = "in-progress";
    else status = "not-started";
    return { number: session.number, status, unlocked, done, total: list.length, steps: list };
  });

  const done = STEPS.filter(isDone).length;
  return {
    total: STEPS.length,
    done,
    percent: Math.round((done / STEPS.length) * 100),
    currentStep,
    currentSession: currentStep?.session ?? 4,
    completedSessions: sessions.filter((s) => s.status === "completed").length,
    sessions,
    steps,
  };
}
