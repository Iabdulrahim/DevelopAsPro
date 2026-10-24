import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ProgressBar";
import { btn, card } from "@/components/ui";
import { adminOverview } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { courseName } from "@/lib/courses";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.admin.title };
}

export default async function AdminPage() {
  await requireAdmin();
  const { m } = await getI18n();
  const t = m.admin;
  const data = await adminOverview();
  const enrolled = data.courses.reduce((s, c) => s + c.enrolled, 0);
  const submitted = data.courses.reduce((s, c) => s + c.submitted, 0);
  const stats: [string, number][] = [
    [t.stats.totalStudents, data.totalStudents],
    [t.stats.activeStudents, data.activeStudents],
    [t.stats.enrolled, enrolled],
    [t.stats.submitted, submitted],
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <header className="bg-gradient-navy rounded-card p-6 text-white shadow-card sm:p-8">
        <p className="text-sm font-bold text-orange">{m.brand.appName} · {t.badge}</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">{t.title}</h1>
        <p className="mt-2 text-white/85">{t.intro}</p>
      </header>

      <section aria-label={t.title} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className={`${card} p-5`}>
            <p className="text-sm font-semibold text-navy-soft">{label}</p>
            <p className="font-display mt-1 text-4xl font-extrabold">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        {data.courses.map((c) => {
          const name = courseName(c.course, m);
          return (
            <article key={c.course} className={`${card} flex flex-col overflow-hidden`}>
              <div className="bg-gradient-orange h-1.5" aria-hidden="true" />
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h2 className="text-2xl font-black">{name.name}</h2>
                <p className="font-semibold text-orange-deep">{name.subtitle}</p>
                <p className="mt-2 text-sm text-navy-soft">{name.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
                  <li className="rounded-full bg-sage-soft px-3 py-1">{t.courseCard.students(c.enrolled)}</li>
                  <li className="rounded-full bg-sage-soft px-3 py-1">{t.courseCard.started(c.started)}</li>
                  <li className="rounded-full bg-sage-soft px-3 py-1">{t.courseCard.submitted(c.submitted)}</li>
                </ul>
                <ProgressBar percent={c.avgPercent} label={t.courseCard.avgProgress} className="mt-4" />
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={`/admin/courses/${c.course}`} className={btn.primary}>
                    {t.courseCard.manage} <ArrowRightIcon className="size-4" />
                    <span className="sr-only">: {name.name}</span>
                  </Link>
                  <Link href={`/admin/courses/${c.course}/content`} className={btn.ghost}>
                    {t.courseCard.content}
                    <span className="sr-only">: {name.name}</span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <Link href="/admin/students" className={btn.secondary}>
        {t.nav.students} <ArrowRightIcon className="size-4" />
      </Link>
    </div>
  );
}
