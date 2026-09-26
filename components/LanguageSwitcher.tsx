"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocaleAction } from "@/app/locale-actions";
import { useI18n } from "./I18nProvider";

/**
 * Shows the OTHER language ("العربية" in English mode, "English" in Arabic mode).
 * `tone="dark"` for the navy header, `tone="light"` for light surfaces.
 */
export function LanguageSwitcher({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "en" ? "ar" : "en";

  function switchLanguage() {
    startTransition(async () => {
      await setLocaleAction(next);
      router.refresh();
    });
  }

  const colors =
    tone === "dark" ? "border-white/25 text-white hover:bg-white/10" : "border-line bg-white text-navy hover:bg-sage-soft";

  return (
    <button
      type="button"
      onClick={switchLanguage}
      disabled={pending}
      lang={next}
      aria-label={m.language.switchLabel}
      title={m.language.switchLabel}
      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-control border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${colors} ${
        next === "ar" ? "font-arabic" : ""
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      {m.language.switchTo}
    </button>
  );
}
