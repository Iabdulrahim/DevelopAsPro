import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountStatusControl, EnrollmentControl, ResetPasswordForm } from "@/components/admin/controls";
import { ExternalIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { card } from "@/components/ui";
import { getPages, type AbpData } from "@/lib/abp/data";
import { designImageUrl, designStatus, getDesignMeta } from "@/lib/abp/designs";
import { getStudent } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { COURSE_IDS, courseName, findStep, stepText } from "@/lib/courses";
import { formatDateTime } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.admin.students.title };
}

export default async function AdminStudentPage({ params }: PageProps<"/admin/students/[id]">) {
  await requireAdmin();
  const { id: raw } = await params;
  const id = Number(raw);
  const student = Number.isInteger(id) && id > 0 ? await getStudent(id) : null;
  if (!student) notFound();
  const { m, locale } = await getI18n();
  const t = m.admin.student;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/admin/students" className="hover:text-navy hover:underline">
          {t.back}
        </Link>{" "}
        / <bdi className="font-semibold text-navy">{student.username}</bdi>
      </nav>

      <header className={`${card} flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6`}>
        <div>
          <h1 className="text-3xl font-black">
            <bdi>{student.displayName}</bdi>
          </h1>
          <p dir="ltr" className="ltr text-start text-navy-soft">
            {student.username}
          </p>
          <p className="mt-1 text-sm text-navy-soft" suppressHydrationWarning>
            {t.created(formatDateTime(student.createdAt, locale))}
          </p>
        </div>
        <StatusBadge status={student.active ? "completed" : "locked"} label={student.active ? m.admin.status.active : m.admin.status.inactive} />
      </header>

      <section className={`${card} p-5 sm:p-6`} aria-labelledby="courses-title">
        <h2 id="courses-title" className="mb-4 text-xl font-bold">
          {t.coursesTitle}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {COURSE_IDS.map((course) => {
            const e = student.enrollments.find((x) => x.course === course);
            const state = e ? (e.active ? "active" : "removed") : "none";
            const p = student.projects[course];
            const step = p?.currentStepId ? findStep(p.currentStepId) : undefined;
            const name = courseName(course, m).name;
            const abpData = (p?.data ?? {}) as AbpData;
            const pages = course === "abp" ? getPages(abpData) : [];
            return (
              <article key={course} className="space-y-3 rounded-control border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{name}</h3>
                  <StatusBadge
                    status={state === "active" ? "completed" : state === "removed" ? "locked" : "not-started"}
                    label={state === "active" ? t.enrolled : state === "removed" ? t.removed : t.notEnrolled}
                  />
                </div>
                {p && (
                  <div className="space-y-1.5 text-sm">
                    <ProgressBar percent={p.percent} label={t.steps(p.done, p.total)} />
                    <p>{step ? t.current(`${step.label} · ${stepText(step, m).title}`) : p.done ? m.admin.course.allDone : t.noProject}</p>
                    {p.updatedAt && <p suppressHydrationWarning>{t.lastSaved(formatDateTime(p.updatedAt, locale))}</p>}
                    <p suppressHydrationWarning>{p.submittedAt ? t.submittedOn(formatDateTime(p.submittedAt, locale)) : t.notSubmitted}</p>
                    {p.finalUrl && (
                      <p>
                        <span className="font-bold">{t.liveUrl} </span>
                        <a href={p.finalUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="inline-flex items-center gap-1 break-all font-semibold text-blue hover:underline">
                          {p.finalUrl} <ExternalIcon className="size-3.5 shrink-0" />
                        </a>
                      </p>
                    )}
                  </div>
                )}
                {pages.some((pg) => getDesignMeta(abpData, pg.id)) && (
                  <div>
                    <p className="mb-2 text-sm font-bold">{t.designs}</p>
                    <ul className="grid grid-cols-3 gap-2">
                      {pages.map((pg) => {
                        const meta = getDesignMeta(abpData, pg.id);
                        if (!meta) return null;
                        const approved = designStatus(abpData, pg.id) !== "uploaded";
                        return (
                          <li key={pg.id} className="space-y-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={designImageUrl(pg.id, meta, student.id)} alt={pg.name} className="aspect-[3/4] w-full rounded-control border border-line bg-cream object-cover" loading="lazy" />
                            <p className="truncate text-xs font-semibold">
                              <bdi>{pg.name}</bdi>
                            </p>
                            <p className="text-xs text-navy-soft">{approved ? t.designApproved : t.designUploaded}</p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                <EnrollmentControl userId={student.id} course={course} courseLabel={name} state={state} />
              </article>
            );
          })}
        </div>
      </section>

      <section className={`${card} p-5 sm:p-6`} aria-labelledby="password-title">
        <h2 id="password-title" className="mb-2 text-xl font-bold">
          {t.password.title}
        </h2>
        <ResetPasswordForm userId={student.id} />
      </section>

      <section className={`${card} p-5 sm:p-6`} aria-labelledby="status-title">
        <h2 id="status-title" className="mb-2 text-xl font-bold">
          {t.account.title}
        </h2>
        <AccountStatusControl userId={student.id} active={student.active} />
      </section>
    </div>
  );
}
