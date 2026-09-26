"use client";

import { useI18n } from "@/components/I18nProvider";

/** Shown while a course page loads from the server. */
export default function Loading() {
  const { m } = useI18n();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6" role="status" aria-live="polite">
      <span className="sr-only">{m.common.loading}</span>
      <div className="animate-pulse space-y-4" aria-hidden="true">
        <div className="h-4 w-48 rounded bg-sage" />
        <div className="h-36 rounded-card bg-white shadow-card" />
        <div className="h-56 rounded-card bg-navy/80" />
        <div className="h-40 rounded-card bg-white shadow-card" />
      </div>
    </div>
  );
}
