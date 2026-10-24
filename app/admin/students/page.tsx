import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card, input } from "@/components/ui";
import { listStudents } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { courseName } from "@/lib/courses";
import { formatDateTime } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.admin.students.title };
}

export default async function AdminStudentsPage({ searchParams }: PageProps<"/admin/students">) {
  await requireAdmin();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.slice(0, 80) : "";
  const { m, locale } = await getI18n();
  const t = m.admin.students;
  const students = await listStudents(search);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/admin" className="hover:text-navy hover:underline">
          {m.admin.course.back}
        </Link>{" "}
        / <span className="font-semibold text-navy">{t.title}</span>
      </nav>
      <header>
        <h1 className="text-3xl font-black">{t.title}</h1>
        <p className="mt-1 text-navy-soft">{t.intro}</p>
      </header>
      <form className="flex flex-wrap items-end gap-2" role="search">
        <div className="min-w-56 flex-1">
          <label htmlFor="q" className="mb-1.5 block text-sm font-bold">
            {t.search}
          </label>
          <input id="q" name="q" defaultValue={search} className={input} dir="auto" />
        </div>
        <button type="submit" className={btn.secondary}>
          {t.searchButton}
        </button>
      </form>
      <section className={`${card} p-4 sm:p-5`}>
        {students.length === 0 ? (
          <p className="text-navy-soft">{t.none}</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-line text-navy-soft">
                  <th scope="col" className="py-2 pe-3 text-start font-bold">
                    {t.columns.student}
                  </th>
                  <th scope="col" className="py-2 pe-3 text-start font-bold">
                    {t.columns.courses}
                  </th>
                  <th scope="col" className="py-2 pe-3 text-start font-bold">
                    {t.columns.status}
                  </th>
                  <th scope="col" className="py-2 pe-3 text-start font-bold">
                    {t.columns.created}
                  </th>
                  <th scope="col" className="py-2 text-start font-bold">
                    <span className="sr-only">{t.view}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-line">
                    <td className="py-3 pe-3">
                      <p className="font-semibold">
                        <bdi>{s.displayName}</bdi>
                      </p>
                      <p dir="ltr" className="ltr text-start text-xs text-navy-soft">
                        {s.username}
                      </p>
                    </td>
                    <td className="py-3 pe-3">
                      {s.courses.length ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {s.courses.map((c) => (
                            <li key={c} className="rounded-full bg-sage-soft px-2.5 py-0.5 text-xs font-semibold">
                              {courseName(c, m).name}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-navy-muted">{t.noCourses}</span>
                      )}
                    </td>
                    <td className="py-3 pe-3">
                      <StatusBadge status={s.active ? "completed" : "locked"} label={s.active ? m.admin.status.active : m.admin.status.inactive} />
                    </td>
                    <td className="py-3 pe-3 whitespace-nowrap" suppressHydrationWarning>
                      {formatDateTime(s.createdAt, locale)}
                    </td>
                    <td className="py-3">
                      <Link href={`/admin/students/${s.id}`} className="font-semibold text-blue underline-offset-4 hover:underline">
                        {t.view}
                        <span className="sr-only">: {s.username}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
