"use client";

/** Last-resort error page (root layout failed). Kept dependency-free. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Roboto, system-ui, sans-serif", background: "#fcf5f0", color: "#0e1f39", padding: "3rem 1.5rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.75rem" }}>Something went wrong</h1>
        <p>Your saved work is safe. Please try again, or tell your instructor if it keeps happening.</p>
        <button
          type="button"
          onClick={reset}
          style={{ marginTop: "1rem", background: "#fcad0f", color: "#0e1f39", border: 0, borderRadius: 8, padding: "0.75rem 1.25rem", fontWeight: 700, cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
