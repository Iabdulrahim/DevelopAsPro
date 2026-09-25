"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertIcon } from "@/components/icons";
import { btn } from "@/components/ui";

/** Shown when loading a course page fails (e.g. the database is unreachable). */
export default function CourseError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <section role="alert" className="rounded-card border-2 border-danger bg-white p-6 text-center shadow-card">
        <AlertIcon className="mx-auto size-8 text-danger" />
        <h1 className="mt-2 text-2xl font-bold">We couldn&apos;t load your project</h1>
        <p className="mt-2 text-navy-soft">
          This is usually a temporary connection problem. Your saved work is safe. Please try again — if it keeps happening, tell
          your instructor.
        </p>
        {error.digest && <p className="mt-2 font-mono text-xs text-navy-muted">Reference: {error.digest}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className={btn.primary}>
            Try again
          </button>
          <Link href="/dashboard" className={btn.ghost}>
            Go to dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
