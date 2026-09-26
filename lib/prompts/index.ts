/**
 * Localized prompt generators. Every prompt exists in English (lib/prompts/en/*) and Arabic
 * (lib/prompts/ar/*) with the same purpose and output structure. UI code calls
 * `getPrompts(locale)` (or `useI18n().prompts`) and never contains prompt text itself.
 */
import type { Locale } from "@/lib/i18n/config";
import type { ProjectData } from "@/lib/project-data";
import * as arCommon from "./ar/common";
import * as arS1 from "./ar/session1";
import * as arS2 from "./ar/session2";
import * as arS3 from "./ar/session3";
import * as arS4 from "./ar/session4";
import * as enCommon from "./en/common";
import * as enS1 from "./en/session1";
import * as enS2 from "./en/session2";
import * as enS3 from "./en/session3";
import * as enS4 from "./en/session4";

type P = (d: ProjectData) => string;

export type PromptSet = {
  /** Placeholder inserted when saved context is missing (used to warn the student). */
  MISSING: string;
  S1A: P;
  S1B: () => string;
  S1C: P;
  S1D: () => string;
  S1E: P;
  S1F: () => string;
  S1G: P;
  S2A: P;
  S2B: () => string;
  S2C: P;
  S2D: P;
  featureSplit: (d: ProjectData) => { completed: string; remaining: string[] };
  S3A: P;
  S3B: P;
  S4A: P;
};

const PROMPTS: Record<Locale, PromptSet> = {
  en: {
    MISSING: enCommon.MISSING,
    S1A: enS1.promptS1A,
    S1B: enS1.promptS1B,
    S1C: enS1.promptS1C,
    S1D: enS1.promptS1D,
    S1E: enS1.promptS1E,
    S1F: enS1.promptS1F,
    S1G: enS1.promptS1G,
    S2A: enS2.promptS2A,
    S2B: enS2.promptS2B,
    S2C: enS2.promptS2C,
    S2D: enS2.promptS2D,
    featureSplit: enS2.featureSplit,
    S3A: enS3.promptS3A,
    S3B: enS3.promptS3B,
    S4A: enS4.promptS4A,
  },
  ar: {
    MISSING: arCommon.MISSING,
    S1A: arS1.promptS1A,
    S1B: arS1.promptS1B,
    S1C: arS1.promptS1C,
    S1D: arS1.promptS1D,
    S1E: arS1.promptS1E,
    S1F: arS1.promptS1F,
    S1G: arS1.promptS1G,
    S2A: arS2.promptS2A,
    S2B: arS2.promptS2B,
    S2C: arS2.promptS2C,
    S2D: arS2.promptS2D,
    featureSplit: arS2.featureSplit,
    S3A: arS3.promptS3A,
    S3B: arS3.promptS3B,
    S4A: arS4.promptS4A,
  },
};

export function getPrompts(locale: Locale): PromptSet {
  return PROMPTS[locale];
}
