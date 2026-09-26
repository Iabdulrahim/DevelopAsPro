/**
 * Locale configuration (pure — safe on client and server).
 * The student's language lives in a long-lived cookie, independent of their login session,
 * so it survives refreshes and logout/login.
 */
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "qiib_lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Dates are shown with Latin digits in both languages (matches progress numbers). */
export function formatDateTime(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleString(locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatTime(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleTimeString(locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
