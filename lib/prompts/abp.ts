/**
 * Localized ABP prompt generators. Every prompt exists in English (lib/prompts/en/abp*.ts) and Arabic
 * (lib/prompts/ar/abp*.ts) with the same purpose and output structure. UI code gets them through
 * `getAbpPrompts(locale)` / `useI18n().abp` and never contains prompt text itself.
 */
import type { AbpData } from "@/lib/abp/data";
import type { Locale } from "@/lib/i18n/config";
import * as arC from "./ar/abp-common";
import * as ar1 from "./ar/abp1";
import * as ar2 from "./ar/abp2";
import * as ar3 from "./ar/abp3";
import * as ar4 from "./ar/abp4";
import * as ar5 from "./ar/abp5";
import * as enC from "./en/abp-common";
import * as en1 from "./en/abp1";
import * as en2 from "./en/abp2";
import * as en3 from "./en/abp3";
import * as en4 from "./en/abp4";
import * as en5 from "./en/abp5";

type P = (d: AbpData) => string;

export type AbpPromptSet = {
  /** Placeholder inserted when saved context is missing (PromptCard warns the student). */
  MISSING: string;
  A1A: P;
  A1B: () => string;
  A1C: P;
  A1D: () => string;
  /** Design image prompt for page `pageIndex` (0-based). */
  A1E: (d: AbpData, pageIndex: number) => string;
  A2A: P;
  A2B: P;
  A3A: P;
  A3B: P;
  /** ChatGPT: the API routes as strict JSON (imported into Step 4.2). */
  A4P: P;
  /** ChatGPT (emergency help in Step 4.2): the API routes as strict JSON for the import. */
  A4J: P;
  A4A: P;
  A4B: P;
  A4C: P;
  A5A: P;
  A5B: P;
  A5C: P;
  /** The Project Blueprint as Markdown. */
  blueprint: P;
  /** Suggested SQL for the student's own database (text only). */
  sql: P;
  /** README.md of the Codex project package. */
  packageReadme: (d: AbpData, files: { designs: string[] }) => string;
};

const ABP_PROMPTS: Record<Locale, AbpPromptSet> = {
  en: {
    MISSING: enC.MISSING,
    A1A: en1.promptA1A,
    A1B: en1.promptA1B,
    A1C: en1.promptA1C,
    A1D: en1.promptA1D,
    A1E: en1.promptA1E,
    A2A: en2.promptA2A,
    A2B: en2.promptA2B,
    A3A: en3.promptA3A,
    A3B: en3.promptA3B,
    A4P: en4.promptA4P,
    A4J: en4.promptA4J,
    A4A: en4.promptA4A,
    A4B: en4.promptA4B,
    A4C: en4.promptA4C,
    A5A: en5.promptA5A,
    A5B: en5.promptA5B,
    A5C: en5.promptA5C,
    blueprint: enC.blueprintText,
    sql: enC.schemaSql,
    packageReadme: en5.packageReadme,
  },
  ar: {
    MISSING: arC.MISSING,
    A1A: ar1.promptA1A,
    A1B: ar1.promptA1B,
    A1C: ar1.promptA1C,
    A1D: ar1.promptA1D,
    A1E: ar1.promptA1E,
    A2A: ar2.promptA2A,
    A2B: ar2.promptA2B,
    A3A: ar3.promptA3A,
    A3B: ar3.promptA3B,
    A4P: ar4.promptA4P,
    A4J: ar4.promptA4J,
    A4A: ar4.promptA4A,
    A4B: ar4.promptA4B,
    A4C: ar4.promptA4C,
    A5A: ar5.promptA5A,
    A5B: ar5.promptA5B,
    A5C: ar5.promptA5C,
    blueprint: arC.blueprintText,
    sql: arC.schemaSql,
    packageReadme: ar5.packageReadme,
  },
};

export function getAbpPrompts(locale: Locale): AbpPromptSet {
  return ABP_PROMPTS[locale];
}
