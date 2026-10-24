import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AbpSummaryCard } from "@/components/abp/AbpSummaryCard";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { ProjectSummaryCard } from "@/components/ProjectSummaryCard";
import { Rich } from "@/components/Rich";
import { SessionCard } from "@/components/SessionCard";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card } from "@/components/ui";
import { appName } from "@/lib/abp/data";
import { courseName, isCourseId, stepHref, stepText, unitText } from "@/lib/courses";
import { updatedAfterSubmission } from "@/lib/course-projects";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { val, type ProjectData } from "@/lib/project-data";

export async function generateMetadata({ params }: PageProps<"/courses/[course]">): Promise<Metadata> {
  const { course } = await params;
  const { m } = await getI18n();
  return { title: isCourseId(course) ? courseName(course, m).name : m.meta.notFound };
}

/** A course's dashboard: progress, "continue", the course's sessions/workshops and the saved project. */
export default async function CourseDashboardPage({ params }: PageProps<"/courses/[course]">) {
  const { course: courseParam } = await params;
  const { user, course, project, progress } = await loadCourseState(courseParam);
  const { m, locale } = await getI18n();
  const id = course.id;
  const units = m.units[id];
  const current = progress.currentStep;
  const qiibData = project.data as ProjectData;
  const projectName = id === "qiib" ? val(qiibData, "projectName") : appName(project.data);
  const hasQiibIdea = id === "qiib" && Boolean(val(qiibData, "bankingProblem") || val(qiibData, "problemChoice"));
  const updated = updatedAfterSubmission(project);
  const flow = id === "qiib" ? m.flow : m.abp.flow;
  const name = courseName(id, m);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/courses" className="hover:text-navy hover:underline">
          {m.common.myCourses}
        </Link>{" "}
        / <span className="font-semibold text-navy">{name.name}</span>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-navy relative overflow-hidden rounded-card text-white shadow-card">
        <Image
          src="/brand/chevron-outline.png"
          alt=""
          aria-hidden="true"
          width={240}
          height={276}
          className="pointer-events-none absolute -bottom-16 start-1/2 hidden h-44 w-auto opacity-25 md:block rtl:-scale-x-100"
        />
        <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className={`text-sm font-bold text-orange ${locale === "en" ? "uppercase tracking-[0.16em]" : ""}`}>
              {name.name} · {name.subtitle}
            </p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">{name.dashboardTitle}</h1>
            <p className="mt-1 text-white/85">{m.dashboard.welcome(user.displayName)}</p>
            {projectName && (
              <p className="mt-1 text-lg text-white/85">
                {m.dashboard.project("")}
                <bdi>{projectName}</bdi>
              </p>
            )}
            <ProgressBar percent={progress.percent} label={m.dashboard.courseProgress} tone="dark" className="mt-6 max-w-lg" />
            <p className="mt-2 text-sm text-white/80">{units.summary(progress.done, progress.total, progress.completedSessions)}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {current ? (
                <>
                  <Link href={stepHref(current)} className={btn.primary}>
                    {progress.done === 0 ? units.startFirst : m.dashboard.continue}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                  <p className="text-sm text-white/85">
                    <Rich text={units.next(current.session, current.label, stepText(current, m).title)} />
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
            height={progress.done === progress.total ? 590 : 512}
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
          {flow.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full border border-line bg-white px-3 py-1 shadow-card">{f}</span>
              {i < flow.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
      </section>

      {/* Sessions / workshops */}
      <section aria-labelledby="units-title">
        <h2 id="units-title" className="mb-4 text-2xl font-bold">
          {units.heading}
        </h2>
        <div className={`grid gap-4 sm:grid-cols-2 ${course.units.length === 5 ? "lg:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4"}`}>
          {progress.sessions.map((sp) => (
            <SessionCard key={sp.number} course={id} progress={sp} m={m} />
          ))}
        </div>
      </section>

      {hasQiibIdea && <ProjectSummaryCard data={qiibData} editHref="/courses/qiib/session/1/final-idea" />}
      {id === "abp" && (
        <>
          <AbpSummaryCard data={project.data} />
          <section className={`${card} flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5`}>
            <div>
              <h2 className="text-lg font-bold">{m.dashboard.blueprint}</h2>
              <p className="text-sm text-navy-soft">{m.dashboard.blueprintText}</p>
            </div>
            <Link href="/courses/abp/blueprint" className={btn.secondary}>
              {m.dashboard.blueprint} <ArrowRightIcon className="size-4" />
            </Link>
          </section>
        </>
      )}

      {current && (
        <p className="text-sm text-navy-soft">
          <Rich text={units.current(unitText(id, current.session, m).title)} />
        </p>
      )}
    </div>
  );
}
