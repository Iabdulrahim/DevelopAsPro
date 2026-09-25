import Link from "next/link";
import { stepHref } from "@/lib/course";
import type { SessionProgress } from "@/lib/progress";
import { CheckIcon, LockIcon } from "./icons";

/** Horizontal step navigation for one session. Scrolls sideways on small screens. */
export function StepRail({ session, activeId }: { session: SessionProgress; activeId?: string }) {
  return (
    <nav aria-label={`Session ${session.number} steps`} className="relative -mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <ol className="flex min-w-max gap-2">
        {session.steps.map(({ step, completed, accessible }) => {
          const active = step.id === activeId;
          const base = "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold whitespace-nowrap";
          const content = (
            <>
              <span
                aria-hidden="true"
                className={`flex size-5 items-center justify-center rounded-full text-[0.7rem] ${
                  completed ? "bg-green text-navy" : active ? "bg-navy text-orange" : "bg-sage text-navy"
                }`}
              >
                {completed ? <CheckIcon className="size-3" /> : !accessible ? <LockIcon className="size-3" /> : null}
              </span>
              <span>
                {step.label} {step.title}
              </span>
              <span className="sr-only">{completed ? "(completed)" : !accessible ? "(locked)" : active ? "(current page)" : ""}</span>
            </>
          );
          return (
            <li key={step.id}>
              {accessible ? (
                <Link
                  href={stepHref(step)}
                  aria-current={active ? "step" : undefined}
                  className={`${base} ${active ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-navy/40"}`}
                >
                  {content}
                </Link>
              ) : (
                <span className={`${base} cursor-not-allowed border-sage bg-sage-soft text-navy-muted`}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
