import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { LOCALE_COOKIE } from "./config";
import { getMessages } from "./messages";

/** The student's chosen language (cookie), defaulting to English. Cached per request. */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** Locale + its messages, for server components, actions and route handlers. */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, m: getMessages(locale) };
}
