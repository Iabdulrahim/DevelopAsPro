import Link from "next/link";
import { stepHref, type SessionNumber } from "@/lib/course";
import type { Messages } from "@/lib/i18n/messages";
import type { SessionProgress } from "@/lib/progress";
import { ArrowRightIcon, LockIcon } from "./icons";
import { StatusBadge } from "./StatusBadge";
import { btn } from "./ui";

/** Dashboard card for one session (also renders the locked state). Server component. */
export function SessionCard({ number, progress, m }: { number: SessionNumber; progress: SessionProgress; m: Messages }) {
  const session = m.course.sessions[number];
  const locked = progress.status === "locked";
  const next = progress.steps.find((s) => !s.completed && s.accessible);
  const href = next ? stepHref(next.step) : `/session/${number}`;
  const percent = Math.round((progress.done / progress.total) * 100);

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-card border shadow-card ${
        locked ? "border-sage bg-sage-soft" : "border-line bg-white"
      }`}
      aria-labelledby={`session-${number}-title`}
    >
      <div className={`h-1.5 ${progress.status === "completed" ? "bg-green" : locked ? "bg-sage" : "bg-gradient-orange"}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`font-display rounded-control px-2.5 pt-1.5 pb-0.5 text-4xl leading-none font-extrabold ${locked ? "bg-sage text-navy" : "bg-navy text-orange"}`}
            aria-hidden="true"
          >
            {String(number).padStart(2, "0")}
          </span>
          <StatusBadge status={progress.status} />
        </div>
        <p className="mt-3 text-sm font-semibold text-navy-soft">{m.common.session(number)}</p>
        <h3 id={`session-${number}-title`} className="text-xl font-bold">
          {session.title}
        </h3>
        <p className="mt-1.5 flex-1 text-sm text-navy-soft">{session.goal}</p>

        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-navy-soft">
            <span>{m.common.stepsDone(progress.done, progress.total)}</span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sage" aria-hidden="true">
            <div className={`h-full rounded-full ${progress.status === "completed" ? "bg-green" : "bg-orange"}`} style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="mt-4">
          {locked ? (
            <p className="flex items-center gap-2 text-sm font-medium text-navy-soft">
              <LockIcon className="size-4" /> {m.sessionCard.unlocks(number - 1)}
            </p>
          ) : (
            <Link
              href={progress.status === "completed" ? `/session/${number}` : href}
              className={progress.status === "completed" ? btn.ghost : btn.primary}
            >
              {progress.status === "completed" ? m.sessionCard.review : progress.done ? m.sessionCard.continue : m.sessionCard.start}
              <ArrowRightIcon className="size-4" />
              <span className="sr-only">: {m.common.session(number)}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
