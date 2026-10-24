"use client";

import { createContext, useContext } from "react";
import { dirFor, type Locale } from "@/lib/i18n/config";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getPrompts, type PromptSet } from "@/lib/prompts";
import { getAbpPrompts, type AbpPromptSet } from "@/lib/prompts/abp";

type I18nValue = { locale: Locale; dir: "ltr" | "rtl"; m: Messages; prompts: PromptSet; abp: AbpPromptSet };

const I18nContext = createContext<I18nValue | null>(null);

/** Provides the active locale to client components (set from the cookie in the root layout). */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value: I18nValue = { locale, dir: dirFor(locale), m: getMessages(locale), prompts: getPrompts(locale), abp: getAbpPrompts(locale) };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** `const { m, locale, prompts, abp } = useI18n()` — interface text, locale and localized prompt generators (QIIB + ABP). */
export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
