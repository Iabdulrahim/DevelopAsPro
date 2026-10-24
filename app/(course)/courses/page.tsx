import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { courseHref, courseName } from "@/lib/courses";
import { getCourseProject } from "@/lib/course-projects";
import { getActiveCourses } from "@/lib/enrollments";
import { getI18n } from "@/lib/i18n/server";
import { computeProgress, lockModeFromEnv } from "@/lib/progress";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.meta.courses };
}

/** My Courses — every course the student is enrolled in, or a friendly "no course yet" message. */
export default async function CoursesPage({ searchParams }: PageProps<"/courses">) {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  const { denied } = await searchParams;
  const { m, locale } = await getI18n();
  const courses = await getActiveCourses(user.id);
  const cards = await Promise.all(
    courses.map(async (id) => {
      const project = await getCourseProject(user.id, id);
      return { id, progress: computeProgress(id, project.completed, lockModeFromEnv()), submitted: Boolean(project.submittedAt) };
    }),
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <section className="bg-gradient-navy relative overflow-hidden rounded-card text-white shadow-card">
        <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className={`text-sm font-bold text-orange ${locale === "en" ? "uppercase tracking-[0.16em]" : ""}`}>{m.platform.welcome(user.displayName)}</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">{m.platform.myCourses}</h1>
            <p className="mt-2 max-w-xl text-white/85">{courses.length ? m.platform.intro : m.brand.tagline}</p>
            <ol className="mt-5 flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label={m.platform.flowLabel}>
              {m.platform.flow.map((f, i) => (
                <li key={f} className="flex items-center gap-2">
                  <span className="rounded-full border border-white/25 px-3 py-1">{f}</span>
                  {i < m.platform.flow.length - 1 && <ArrowRightIcon className="size-4 text-orange" />}
                </li>
              ))}
            </ol>
          </div>
          <Image src="/brand/mascot-wave.png" alt="" aria-hidden="true" width={520} height={450} className="hidden h-44 w-auto md:block" priority />
        </div>
      </section>

      {typeof denied === "string" && (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-orange bg-white p-4 font-medium">
          <AlertIcon className="mt-0.5 size-5 shrink-0 text-orange-deep" />
          {m.platform.denied}
        </p>
      )}

      {cards.length === 0 ? (
        <section className="rounded-card border border-sage bg-sage-soft p-6 text-center sm:p-10">
          <Image src="/brand/mascot-think.png" alt="" aria-hidden="true" width={423} height={620} className="mx-auto h-32 w-auto" />
          <h2 className="mt-3 text-2xl font-bold">{m.platform.noCoursesTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-navy-soft">{m.platform.noCoursesText}</p>
        </section>
      ) : (
        <section aria-labelledby="my-courses" className="grid gap-5 md:grid-cols-2">
          <h2 id="my-courses" className="sr-only">
            {m.platform.myCourses}
          </h2>
          {cards.map(({ id, progress, submitted }) => {
            const c = courseName(id, m);
            const done = progress.done === progress.total;
            return (
              <article key={id} className={`${card} flex flex-col overflow-hidden`}>
                <div className={`h-1.5 ${done ? "bg-green" : "bg-gradient-orange"}`} aria-hidden="true" />
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-2xl font-black">{c.name}</h3>
                      <p className="font-semibold text-orange-deep">{c.subtitle}</p>
                    </div>
                    {submitted ? (
                      <StatusBadge status="completed" label={m.status.submitted} />
                    ) : (
                      <StatusBadge status={done ? "completed" : progress.done ? "in-progress" : "not-started"} />
                    )}
                  </div>
                  <p className="mt-3 flex-1 text-navy-soft">{c.description}</p>
                  <ProgressBar percent={progress.percent} label={m.common.stepsDone(progress.done, progress.total)} className="mt-5" />
                  <Link href={courseHref(id)} className={`${btn.primary} mt-5 self-start`}>
                    {m.platform.open} <ArrowRightIcon className="size-4" />
                    <span className="sr-only">: {c.name}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
