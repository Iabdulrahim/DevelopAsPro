"use client";

import { createContext, useContext } from "react";
import type { AbpData, AbpFieldKey } from "@/lib/abp/data";
import type { CourseId } from "@/lib/courses";
import type { FieldKey, ProjectData } from "@/lib/project-data";

/** Server-computed facts some steps need (read-only). */
export type StepExtras = {
  displayName: string;
  submittedAt: string | null;
  updatedAfterSubmission: boolean;
  percent: number;
  completedSteps: number;
  totalSteps: number;
};

export type StepContextValue<D = ProjectData, K extends string = FieldKey> = {
  course: CourseId;
  /** Current (possibly unsaved) values of this step's fields */
  values: Record<string, unknown>;
  /** All saved project data merged with this step's current values — use for prompts */
  data: D;
  text: (key: K) => string;
  list: (key: K) => string[];
  set: (key: K, value: unknown) => void;
  setMany: (patch: Partial<Record<K, unknown>>) => void;
  extras: StepExtras;
  completed: boolean;
  /** Persist immediately (used by in-step actions such as “Submit”). */
  saveNow: () => Promise<boolean>;
};

export const StepContext = createContext<StepContextValue<Record<string, unknown>, string> | null>(null);

/** QIIB steps: typed with the QIIB ProjectData / FieldKey. */
export function useStep(): StepContextValue {
  const ctx = useContext(StepContext);
  if (!ctx) throw new Error("useStep must be used inside <StepShell>");
  return ctx as unknown as StepContextValue;
}

/** ABP steps: typed with AbpData / AbpFieldKey. */
export function useAbpStep(): StepContextValue<AbpData, AbpFieldKey> {
  const ctx = useContext(StepContext);
  if (!ctx) throw new Error("useAbpStep must be used inside <StepShell>");
  return ctx as unknown as StepContextValue<AbpData, AbpFieldKey>;
}
