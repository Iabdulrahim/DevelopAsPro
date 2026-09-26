import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { ProjectSummaryCard } from "@/components/ProjectSummaryCard";
import { Rich } from "@/components/Rich";
import { SessionCard } from "@/components/SessionCard";
import { StatusBadge } from "@/components/StatusBadge";
import { btn } from "@/components/ui";
import { SESSION_NUMBERS, stepHref, stepText } from "@/lib/course";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { updatedAfterSubmission } from "@/lib/project";
import { val } from "@/lib/project-data";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.meta.dashboard };
}

export default async function DashboardPage() {
  const { user, project, progress } = await loadCourseState();
  const { m, locale } = await getI18n();
  const current = progress.currentStep;
  const projectName = val(project.data, "projectName");
  const hasIdea = Boolean(val(project.data, "bankingProblem") || val(project.data, "problemChoice"));
  const updated = updatedAfterSubmission(project);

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
          className="pointer-events-none absolute -bottom-16 start-1/2 hidden h-44 w-auto opacity-25 md:block rtl:-scale-x-100"
        />
        <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className={`text-sm font-bold text-orange ${locale === "en" ? "uppercase tracking-[0.16em]" : ""}`}>
              {m.dashboard.welcome(user.displayName)}
            </p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">{m.dashboard.title}</h1>
            {projectName && (
              <p className="mt-1 text-lg text-white/85">
                {m.dashboard.project("")}
                <bdi>{projectName}</bdi>
              </p>
            )}
            <ProgressBar percent={progress.percent} label={m.dashboard.courseProgress} tone="dark" className="mt-6 max-w-lg" />
            <p className="mt-2 text-sm text-white/80">{m.dashboard.summary(progress.done, progress.total, progress.completedSessions)}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {current ? (
                <>
                  <Link href={stepHref(current)} className={btn.primary}>
                    {progress.done === 0 ? m.dashboard.startSession1 : m.dashboard.continue}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                  <p className="text-sm text-white/85">
                    <Rich text={m.dashboard.next(current.session, current.label, stepText(current, m).title)} />
                  </p>
                </>
              ) : (
                <p className="inline-flex flex-wrap items-center gap-2 font-semibold">
                  <CheckCircleIcon className="size-5 text-lime" />
                  {m.dashboard.allComplete}
                  {project.submittedAt && (
                    <StatusBadge
                      onDark
                      status={updated ? "in-progress" : "completed"}
                      label={updated ? m.status.updatedAfterSubmission : m.status.submitted}
                    />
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
          {m.flowLabel}
        </h2>
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {m.flow.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full border border-line bg-white px-3 py-1 shadow-card">{f}</span>
              {i < m.flow.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
      </section>

      {/* Sessions */}
      <section aria-labelledby="sessions-title">
        <h2 id="sessions-title" className="mb-4 text-2xl font-bold">
          {m.dashboard.sessionsTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SESSION_NUMBERS.map((n) => (
            <SessionCard key={n} number={n} progress={progress.sessions[n - 1]} m={m} />
          ))}
        </div>
      </section>

      {hasIdea && <ProjectSummaryCard data={project.data} editHref="/session/1/final-idea" />}

      {current && (
        <p className="text-sm text-navy-soft">
          <Rich text={m.dashboard.currentSession(m.course.sessions[current.session].title)} />
        </p>
      )}
    </div>
  );
}
