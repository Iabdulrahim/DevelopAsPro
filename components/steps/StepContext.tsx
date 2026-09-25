"use client";

import { createContext, useContext } from "react";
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

export type StepContextValue = {
  /** Current (possibly unsaved) values of this step's fields */
  values: Record<string, unknown>;
  /** All saved project data merged with this step's current values — use for prompts */
  data: ProjectData;
  text: (key: FieldKey) => string;
  list: (key: FieldKey) => string[];
  set: (key: FieldKey, value: unknown) => void;
  setMany: (patch: Partial<Record<FieldKey, unknown>>) => void;
  extras: StepExtras;
  completed: boolean;
  /** Persist immediately (used by in-step actions such as “Submit”). */
  saveNow: () => Promise<boolean>;
};

export const StepContext = createContext<StepContextValue | null>(null);

export function useStep(): StepContextValue {
  const ctx = useContext(StepContext);
  if (!ctx) throw new Error("useStep must be used inside <StepShell>");
  return ctx;
}
