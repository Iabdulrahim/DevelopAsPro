import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, CheckIcon, LockIcon } from "@/components/icons";
import { Rich } from "@/components/Rich";
import { Rubric } from "@/components/Rubric";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card } from "@/components/ui";
import { courseHref, courseName, isCourseId, isUnit, stepHref, stepText, unitText } from "@/lib/courses";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/courses/[course]/session/[session]">): Promise<Metadata> {
  const { course, session } = await params;
  const { m } = await getI18n();
  const n = Number(session);
  if (!isCourseId(course) || !isUnit(course, n)) return { title: m.meta.notFound };
  return { title: m.meta.session(m.units[course].label(n), unitText(course, n, m).title) };
}

export default async function SessionPage({ params, searchParams }: PageProps<"/courses/[course]/session/[session]">) {
  const { course: courseParam, session: raw } = await params;
  const { complete } = await searchParams;
  const { course, progress } = await loadCourseState(courseParam);
  const n = Number(raw);
  if (!isUnit(course.id, n)) notFound();

  const { m, locale } = await getI18n();
  const id = course.id;
  const units = m.units[id];
  const session = unitText(id, n, m);
  const sp = progress.sessions.find((s) => s.number === n)!;
  const nextN = n + 1;
  const nextProgress = progress.sessions.find((s) => s.number === nextN) ?? null;
  const firstOpen = sp.steps.find((s) => !s.completed && s.accessible) ?? sp.steps[0];
  const justCompleted = complete === "1" && sp.status === "completed";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/courses" className="hover:text-navy hover:underline">
          {m.common.myCourses}
        </Link>{" "}
        /{" "}
        <Link href={courseHref(id)} className="hover:text-navy hover:underline">
          {courseName(id, m).name}
        </Link>{" "}
        / <span className="font-semibold text-navy">{units.label(n)}</span>
      </nav>

      {justCompleted && (
        <section
          className="bg-gradient-navy flex flex-col items-center gap-5 overflow-hidden rounded-card p-6 text-white shadow-card sm:flex-row sm:p-8"
          aria-live="polite"
        >
          <Image src="/brand/mascot-flag.png" alt="" aria-hidden="true" width={520} height={590} className="h-32 w-auto" priority />
          <div>
            <StatusBadge onDark status="completed" label={units.complete(n)} />
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">{units.completeTitle(n)}</h2>
            {nextProgress?.unlocked ? (
              <>
                <p className="mt-1 text-white/85">
                  <Rich text={units.unlocked(nextN, unitText(id, nextN, m).title)} />
                </p>
                <Link href={stepHref(nextProgress.steps[0].step)} className={`${btn.primary} mt-4`}>
                  {units.start(nextN)} <ArrowRightIcon className="size-4" />
                </Link>
              </>
            ) : (
              <Link href={courseHref(id)} className={`${btn.primary} mt-4`}>
                {m.common.backToDashboard} <ArrowRightIcon className="size-4" />
              </Link>
            )}
          </div>
        </section>
      )}

      <header className={`${card} relative overflow-hidden p-5 sm:p-7`}>
        <span
          className="font-display pointer-events-none absolute -top-3 end-4 text-[7rem] leading-none font-extrabold text-navy/6"
          aria-hidden="true"
        >
          {String(n).padStart(2, "0")}
        </span>
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <p className={`text-sm font-bold text-navy-soft ${locale === "en" ? "uppercase tracking-[0.14em]" : ""}`}>{units.label(n)}</p>
            <StatusBadge status={sp.status} />
          </div>
          <h1 className="mt-1 text-3xl font-black sm:text-4xl">{session.title}</h1>
          <p className="mt-2 max-w-3xl text-lg text-navy-soft">{session.goal}</p>
          <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label={units.flowLabel}>
            {session.flow.map((f, i) => (
              <li key={f} className="flex items-center gap-2">
                <span className="rounded-full bg-sage-soft px-3 py-1">{f}</span>
                {i < session.flow.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
              </li>
            ))}
          </ol>
        </div>
      </header>

      {!sp.unlocked ? (
        <section className="rounded-card border border-sage bg-sage-soft p-6 text-center">
          <LockIcon className="mx-auto size-8" />
          <h2 className="mt-2 text-xl font-bold">{units.lockedTitle}</h2>
          <p className="mt-1 text-navy-soft">{units.lockedText(n - 1)}</p>
          {progress.currentStep && (
            <Link href={stepHref(progress.currentStep)} className={`${btn.primary} mt-4`}>
              {m.sessionPage.goToCurrent} <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="steps-title" className={`${card} p-4 sm:p-5`}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="steps-title" className="text-xl font-bold">
                {m.sessionPage.steps}
              </h2>
              <span className="text-sm font-semibold text-navy-soft">{m.common.doneOf(sp.done, sp.total)}</span>
            </div>
            <ol className="space-y-2">
              {sp.steps.map(({ step, completed, accessible, current }) => {
                const text = stepText(step, m);
                return (
                  <li key={step.id}>
                    {accessible ? (
                      <Link
                        href={stepHref(step)}
                        className={`flex items-center gap-3 rounded-control border px-3 py-3 transition-colors hover:border-navy/40 ${
                          current ? "border-orange bg-orange-soft" : "border-line"
                        }`}
                      >
                        <span className="font-display w-10 shrink-0 text-center text-lg font-extrabold text-navy">{step.label}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{text.title}</span>
                          <span className="block text-sm text-navy-soft">{text.output}</span>
                        </span>
                        {completed ? (
                          <StatusBadge status="completed" />
                        ) : current ? (
                          <StatusBadge status="current" label={m.status.upNext} />
                        ) : (
                          <ArrowRightIcon className="size-4" />
                        )}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 rounded-control border border-sage bg-sage-soft px-3 py-3 text-navy-muted">
                        <span className="font-display w-10 shrink-0 text-center text-lg font-extrabold">{step.label}</span>
                        <span className="min-w-0 flex-1 font-semibold">{text.title}</span>
                        <StatusBadge status="locked" />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {sp.status !== "completed" && firstOpen && (
              <Link href={stepHref(firstOpen.step)} className={`${btn.primary} mt-4`}>
                {sp.done ? m.sessionPage.continueWith(firstOpen.step.label) : m.sessionPage.startWith(firstOpen.step.label)}{" "}
                <ArrowRightIcon className="size-4" />
              </Link>
            )}
          </section>

          <aside className="space-y-6">
            <section className={`${card} p-4 sm:p-5`} aria-labelledby="outcomes-title">
              <h2 id="outcomes-title" className="mb-3 text-lg font-bold">
                {units.outcomes}
              </h2>
              <ul className="space-y-2">
                {session.outcomes.map((o) => (
                  <li key={o} className="flex gap-2 text-[0.95rem]">
                    <CheckIcon className="mt-1 size-4 shrink-0 text-orange-deep" />
                    {o}
                  </li>
                ))}
              </ul>
            </section>
            {id === "qiib" && n === 4 && <Rubric />}
          </aside>
        </div>
      )}
    </div>
  );
}
