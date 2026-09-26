import { ar } from "@/messages/ar";
import { en, type Messages } from "@/messages/en";
import type { Locale } from "./config";

const MESSAGES: Record<Locale, Messages> = { en, ar };

/** All interface text for a locale. Pure — usable in server and client code. */
export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

export type { Messages };
