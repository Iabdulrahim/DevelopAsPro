import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { ProjectSummaryCard } from "@/components/ProjectSummaryCard";
import { SessionCard } from "@/components/SessionCard";
import { StatusBadge } from "@/components/StatusBadge";
import { btn } from "@/components/ui";
import { getSession, SESSIONS, stepHref } from "@/lib/course";
import { loadCourseState } from "@/lib/course-state";
import { updatedAfterSubmission } from "@/lib/project";
import { val } from "@/lib/project-data";

export const metadata: Metadata = { title: "Dashboard" };

const FLOW = ["Think", "Define", "Ask AI", "Decide", "Build", "Test", "Improve", "Present"];

export default async function DashboardPage() {
  const { user, project, progress } = await loadCourseState();
  const current = progress.currentStep;
  const projectName = val(project.data, "projectName");
  const hasIdea = Boolean(val(project.data, "bankingProblem") || val(project.data, "problemChoice"));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero */}
      <section className="bg-gradient-navy relative overflow-hidden rounded-card text-white shadow-card">
        <Image
          src="/brand/chevron-outline.png"
          alt=""
          aria-hidden="true"
          width={240}
          height={277}
          className="pointer-events-none absolute -bottom-16 left-1/2 hidden h-44 w-auto opacity-25 md:block"
        />
        <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange">Welcome, {user.displayName}</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Your AI Banking Challenge</h1>
            {projectName && <p className="mt-1 text-lg text-white/85">Project: {projectName}</p>}
            <ProgressBar percent={progress.percent} tone="dark" className="mt-6 max-w-lg" />
            <p className="mt-2 text-sm text-white/80">
              {progress.done} of {progress.total} steps completed · {progress.completedSessions} of 4 sessions complete
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {current ? (
                <>
                  <Link href={stepHref(current)} className={btn.primary}>
                    {progress.done === 0 ? "Start Session 1" : "Continue where you left off"}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                  <p className="text-sm text-white/85">
                    Next: <strong>Session {current.session}</strong>, Step {current.label} — {current.title}
                  </p>
                </>
              ) : (
                <p className="inline-flex flex-wrap items-center gap-2 font-semibold">
                  <CheckCircleIcon className="size-5 text-lime" />
                  All steps complete
                  {project.submittedAt && (
                    <StatusBadge onDark status={updatedAfterSubmission(project) ? "in-progress" : "completed"} label={updatedAfterSubmission(project) ? "Updated after submission" : "Submitted"} />
                  )}
                </p>
              )}
            </div>
          </div>
          <Image
            src={progress.done === progress.total ? "/brand/mascot-flag.png" : "/brand/mascot-laptop.png"}
            alt=""
            aria-hidden="true"
            width={520}
            height={512}
            className="hidden h-44 w-auto md:block lg:h-52"
            priority
          />
        </div>
      </section>

      {/* Learning flow */}
      <section aria-labelledby="flow-title">
        <h2 id="flow-title" className="sr-only">
          Learning flow
        </h2>
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full border border-line bg-white px-3 py-1 shadow-card">{f}</span>
              {i < FLOW.length - 1 && (
                <span aria-hidden="true" className="text-orange-deep">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Sessions */}
      <section aria-labelledby="sessions-title">
        <h2 id="sessions-title" className="mb-4 text-2xl font-bold">
          Your four sessions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SESSIONS.map((s) => (
            <SessionCard key={s.number} session={s} progress={progress.sessions[s.number - 1]} />
          ))}
        </div>
      </section>

      {hasIdea && <ProjectSummaryCard data={project.data} editHref="/session/1/final-idea" />}

      {current && (
        <p className="text-sm text-navy-soft">
          Current session: <strong>{getSession(current.session)?.title}</strong>. Completed steps can always be reopened from the
          session pages.
        </p>
      )}
    </div>
  );
}
