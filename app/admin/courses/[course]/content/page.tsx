import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { card } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { courseName, getCourse, isCourseId, stepsForUnit, stepText, unitText } from "@/lib/courses";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/admin/courses/[course]/content">): Promise<Metadata> {
  const { course } = await params;
  const { m } = await getI18n();
  return { title: isCourseId(course) ? m.admin.content.title(courseName(course, m).name) : m.meta.notFound };
}

/** Read-only course structure for administrative review (no student data, no impersonation). */
export default async function AdminCourseContentPage({ params }: PageProps<"/admin/courses/[course]/content">) {
  await requireAdmin();
  const { course } = await params;
  if (!isCourseId(course)) notFound();
  const { m } = await getI18n();
  const t = m.admin.content;
  const name = courseName(course, m).name;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/admin" className="hover:text-navy hover:underline">
          {m.admin.course.back}
        </Link>{" "}
        /{" "}
        <Link href={`/admin/courses/${course}`} className="hover:text-navy hover:underline">
          {name}
        </Link>
      </nav>
      <header>
        <h1 className="text-3xl font-black">{t.title(name)}</h1>
        <p className="mt-1 text-navy-soft">{t.intro}</p>
      </header>
      {getCourse(course).units.map((n) => {
        const u = unitText(course, n, m);
        const steps = stepsForUnit(course, n);
        return (
          <section key={n} className={`${card} p-5 sm:p-6`} aria-labelledby={`unit-${n}`}>
            <p className="text-sm font-bold text-navy-soft">
              {m.units[course].label(n)} · {t.steps(steps.length)}
            </p>
            <h2 id={`unit-${n}`} className="text-xl font-bold">
              {u.title}
            </h2>
            <p className="mt-1 text-sm text-navy-soft">{u.goal}</p>
            <ol className="mt-4 space-y-2">
              {steps.map((s) => {
                const text = stepText(s, m);
                return (
                  <li key={s.id} className="flex gap-3 rounded-control border border-line p-3">
                    <span className="font-display w-10 shrink-0 text-center text-lg font-extrabold">{s.label}</span>
                    <div className="min-w-0">
                      <p className="font-semibold">{text.title}</p>
                      <p className="text-sm text-navy-soft">{text.summary}</p>
                      <p className="mt-1 text-xs">
                        <span className="font-bold">{t.output}</span> {text.output}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
