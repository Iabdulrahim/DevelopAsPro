import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddStudentsPanel, AssignStudentForm } from "@/components/admin/controls";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card } from "@/components/ui";
import { courseRoster, type RosterEntry } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { courseName, findStep, isCourseId, stepText, type CourseId } from "@/lib/courses";
import { formatDateTime } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/admin/courses/[course]">): Promise<Metadata> {
  const { course } = await params;
  const { m } = await getI18n();
  return { title: isCourseId(course) ? `${courseName(course, m).name} · ${m.admin.badge}` : m.meta.notFound };
}

export default async function AdminCoursePage({ params }: PageProps<"/admin/courses/[course]">) {
  await requireAdmin();
  const { course } = await params;
  if (!isCourseId(course)) notFound();
  const { m, locale } = await getI18n();
  const t = m.admin.course;
  const name = courseName(course, m);
  const roster = await courseRoster(course);
  const active = roster.filter((r) => r.enrollmentActive);
  const removed = roster.filter((r) => !r.enrollmentActive);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/admin" className="hover:text-navy hover:underline">
          {t.back}
        </Link>{" "}
        / <span className="font-semibold text-navy">{name.name}</span>
      </nav>

      <header className={`${card} flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6`}>
        <div>
          <h1 className="text-3xl font-black">{name.name}</h1>
          <p className="font-semibold text-orange-deep">{name.subtitle}</p>
          <p className="mt-1 text-sm text-navy-soft">{t.studentsCount(active.length)}</p>
        </div>
        <Link href={`/admin/courses/${course}/content`} className={btn.ghost}>
          {m.admin.courseCard.content}
        </Link>
      </header>

      <section className={`${card} space-y-6 p-5 sm:p-6`}>
        <AddStudentsPanel course={course} courseLabel={name.name} startOpen={active.length === 0} />
        <div className="border-t border-line pt-5">
          <AssignStudentForm course={course} />
        </div>
      </section>

      <section className={`${card} p-5 sm:p-6`} aria-labelledby="roster-title">
        <h2 id="roster-title" className="mb-3 text-xl font-bold">
          {t.studentsTitle}
        </h2>
        {active.length === 0 ? <p className="text-navy-soft">{t.none}</p> : <Roster rows={active} course={course} m={m} locale={locale} />}
      </section>

      {removed.length > 0 && (
        <section className={`${card} p-5 sm:p-6`} aria-labelledby="removed-title">
          <h2 id="removed-title" className="text-lg font-bold">
            {t.removedTitle}
          </h2>
          <p className="mb-3 text-sm text-navy-soft">{t.removedHint}</p>
          <Roster rows={removed} course={course} m={m} locale={locale} />
        </section>
      )}
    </div>
  );
}

function Roster({ rows, course, m, locale }: { rows: RosterEntry[]; course: CourseId; m: Messages; locale: "en" | "ar" }) {
  const t = m.admin.course;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[44rem] text-sm">
        <thead>
          <tr className="border-b border-line text-navy-soft">
            <th scope="col" className="py-2 pe-3 text-start font-bold">
              {t.columns.student}
            </th>
            <th scope="col" className="w-48 py-2 pe-3 text-start font-bold">
              {t.columns.progress}
            </th>
            <th scope="col" className="py-2 pe-3 text-start font-bold">
              {t.columns.current}
            </th>
            <th scope="col" className="py-2 pe-3 text-start font-bold">
              {t.columns.updated}
            </th>
            <th scope="col" className="py-2 pe-3 text-start font-bold">
              {t.columns.status}
            </th>
            <th scope="col" className="py-2 text-start font-bold">
              <span className="sr-only">{t.view}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const step = r.project.currentStepId ? findStep(r.project.currentStepId) : undefined;
            return (
              <tr key={r.id} className="border-b border-line align-top">
                <td className="py-3 pe-3">
                  <p className="font-semibold">
                    <bdi>{r.displayName}</bdi>
                  </p>
                  <p dir="ltr" className="ltr text-start text-xs text-navy-soft">
                    {r.username}
                  </p>
                </td>
                <td className="py-3 pe-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-sage" aria-hidden="true">
                      <div className="h-full rounded-full bg-orange" style={{ width: `${r.project.percent}%` }} />
                    </div>
                    <span className="w-24 shrink-0 text-xs font-semibold">{m.admin.student.steps(r.project.done, r.project.total)}</span>
                  </div>
                </td>
                <td className="py-3 pe-3">{step ? `${step.label} · ${stepText(step, m).title}` : r.project.done ? t.allDone : t.notStarted}</td>
                <td className="py-3 pe-3 whitespace-nowrap" suppressHydrationWarning>
                  {r.project.updatedAt ? formatDateTime(r.project.updatedAt, locale) : t.never}
                </td>
                <td className="space-y-1 py-3 pe-3">
                  {!r.accountActive && <StatusBadge status="locked" label={t.accountInactive} />}
                  {r.project.submittedAt ? <StatusBadge status="completed" label={t.submitted} /> : null}
                  {r.accountActive && !r.project.submittedAt && <StatusBadge status={r.project.done ? "in-progress" : "not-started"} />}
                </td>
                <td className="py-3">
                  <Link href={`/admin/students/${r.id}?course=${course}`} className="font-semibold text-blue underline-offset-4 hover:underline">
                    {t.view}
                    <span className="sr-only">: {r.username}</span>
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
