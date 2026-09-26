import { Rich } from "./Rich";
import { card } from "./ui";

/** Plain information card (visually distinct from the navy PromptCard). */
export function InfoCard({
  title,
  children,
  tone = "white",
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  tone?: "white" | "sage" | "orange";
  className?: string;
}) {
  const toneClass =
    tone === "sage"
      ? "rounded-card border border-sage bg-sage-soft"
      : tone === "orange"
        ? "rounded-card border-s-4 border-orange bg-white shadow-card"
        : card;
  return (
    <section className={`${toneClass} p-4 sm:p-5 ${className}`}>
      {title && <h2 className="mb-2 text-lg font-bold">{title}</h2>}
      <div className="text-[0.95rem] text-navy">{children}</div>
    </section>
  );
}

/** Numbered "How to do this step" instructions (each step may use **bold**, `code` and [links](…)). */
export function HowTo({ steps, title }: { steps: string[]; title: string }) {
  return (
    <InfoCard title={title} tone="orange">
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span
              aria-hidden="true"
              className="font-display flex size-6 shrink-0 items-center justify-center rounded-full bg-navy pt-0.5 text-sm font-bold text-orange"
            >
              {i + 1}
            </span>
            <span className="pt-0.5">
              <Rich text={s} />
            </span>
          </li>
        ))}
      </ol>
    </InfoCard>
  );
}
