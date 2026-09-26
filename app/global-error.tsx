"use client";

/**
 * Last-resort error page (the root layout itself failed, so the language provider is unavailable).
 * Kept dependency-free and bilingual.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Roboto, system-ui, sans-serif", background: "#fcf5f0", color: "#0e1f39", padding: "3rem 1.5rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.75rem" }}>Something went wrong</h1>
        <p>Your saved work is safe. Please try again, or tell your instructor if it keeps happening.</p>
        <h2 lang="ar" dir="rtl" style={{ fontSize: "1.5rem", marginTop: "2rem" }}>
          حدث خطأ ما
        </h2>
        <p lang="ar" dir="rtl">
          عملك المحفوظ بأمان. حاول مرة أخرى، أو أبلغ المدرّب إذا تكررت المشكلة.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{ marginTop: "1rem", background: "#fcad0f", color: "#0e1f39", border: 0, borderRadius: 8, padding: "0.75rem 1.25rem", fontWeight: 700, cursor: "pointer" }}
        >
          Try again · حاول مرة أخرى
        </button>
      </body>
    </html>
  );
}
