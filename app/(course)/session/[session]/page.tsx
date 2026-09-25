import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, CheckIcon, LockIcon } from "@/components/icons";
import { Rubric } from "@/components/Rubric";
import { StatusBadge } from "@/components/StatusBadge";
import { btn, card } from "@/components/ui";
import { getSession, stepHref } from "@/lib/course";
import { loadCourseState } from "@/lib/course-state";

export async function generateMetadata({ params }: PageProps<"/session/[session]">): Promise<Metadata> {
  const { session } = await params;
  const s = getSession(Number(session));
  return { title: s ? `Session ${s.number}: ${s.title}` : "Session" };
}

export default async function SessionPage({ params, searchParams }: PageProps<"/session/[session]">) {
  const { session: raw } = await params;
  const { complete } = await searchParams;
  const session = getSession(Number(raw));
  if (!session) notFound();

  const { progress } = await loadCourseState();
  const sp = progress.sessions[session.number - 1];
  const nextSession = getSession(session.number + 1);
  const nextProgress = nextSession ? progress.sessions[nextSession.number - 1] : null;
  const firstOpen = sp.steps.find((s) => !s.completed && s.accessible) ?? sp.steps[0];
  const justCompleted = complete === "1" && sp.status === "completed";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-navy-soft">
        <Link href="/dashboard" className="hover:text-navy hover:underline">
          Dashboard
        </Link>{" "}
        / <span className="font-semibold text-navy">Session {session.number}</span>
      </nav>

      {justCompleted && (
        <section className="bg-gradient-navy flex flex-col items-center gap-5 overflow-hidden rounded-card p-6 text-white shadow-card sm:flex-row sm:p-8" aria-live="polite">
          <Image src="/brand/mascot-flag.png" alt="" aria-hidden="true" width={520} height={590} className="h-32 w-auto" priority />
          <div>
            <StatusBadge onDark status="completed" label={`Session ${session.number} complete`} />
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">Great work — Session {session.number} is complete!</h2>
            {nextSession && nextProgress?.unlocked ? (
              <>
                <p className="mt-1 text-white/85">
                  Session {nextSession.number}: <strong>{nextSession.title}</strong> is now unlocked.
                </p>
                <Link href={stepHref(nextProgress.steps[0].step)} className={`${btn.primary} mt-4`}>
                  Start Session {nextSession.number} <ArrowRightIcon className="size-4" />
                </Link>
              </>
            ) : (
              <Link href="/dashboard" className={`${btn.primary} mt-4`}>
                Back to dashboard <ArrowRightIcon className="size-4" />
              </Link>
            )}
          </div>
        </section>
      )}

      <header className={`${card} relative overflow-hidden p-5 sm:p-7`}>
        <span className="font-display pointer-events-none absolute -top-3 right-4 text-[7rem] leading-none font-extrabold text-navy/6" aria-hidden="true">
          {String(session.number).padStart(2, "0")}
        </span>
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-navy-soft">Session {session.number}</p>
            <StatusBadge status={sp.status} />
          </div>
          <h1 className="mt-1 text-3xl font-black sm:text-4xl">{session.title}</h1>
          <p className="mt-2 max-w-3xl text-lg text-navy-soft">{session.goal}</p>
          <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="Session flow">
            {session.flow.map((f, i) => (
              <li key={f} className="flex items-center gap-2">
                <span className="rounded-full bg-sage-soft px-3 py-1">{f}</span>
                {i < session.flow.length - 1 && <span aria-hidden="true" className="text-orange-deep">→</span>}
              </li>
            ))}
          </ol>
        </div>
      </header>

      {!sp.unlocked ? (
        <section className="rounded-card border border-sage bg-sage-soft p-6 text-center">
          <LockIcon className="mx-auto size-8" />
          <h2 className="mt-2 text-xl font-bold">This session is locked</h2>
          <p className="mt-1 text-navy-soft">It unlocks when you complete Session {session.number - 1}.</p>
          {progress.currentStep && (
            <Link href={stepHref(progress.currentStep)} className={`${btn.primary} mt-4`}>
              Go to your current step <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="steps-title" className={`${card} p-4 sm:p-5`}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="steps-title" className="text-xl font-bold">
                Steps
              </h2>
              <span className="text-sm font-semibold text-navy-soft">
                {sp.done} of {sp.total} done
              </span>
            </div>
            <ol className="space-y-2">
              {sp.steps.map(({ step, completed, accessible, current }) => (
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
                        <span className="block font-semibold">{step.title}</span>
                        <span className="block text-sm text-navy-soft">{step.output}</span>
                      </span>
                      {completed ? (
                        <StatusBadge status="completed" />
                      ) : current ? (
                        <StatusBadge status="current" label="Up next" />
                      ) : (
                        <ArrowRightIcon className="size-4" />
                      )}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 rounded-control border border-sage bg-sage-soft px-3 py-3 text-navy-muted">
                      <span className="font-display w-10 shrink-0 text-center text-lg font-extrabold">{step.label}</span>
                      <span className="min-w-0 flex-1 font-semibold">{step.title}</span>
                      <StatusBadge status="locked" />
                    </div>
                  )}
                </li>
              ))}
            </ol>
            {sp.status !== "completed" && firstOpen && (
              <Link href={stepHref(firstOpen.step)} className={`${btn.primary} mt-4`}>
                {sp.done ? "Continue" : "Start"} with Step {firstOpen.step.label} <ArrowRightIcon className="size-4" />
              </Link>
            )}
          </section>

          <aside className="space-y-6">
            <section className={`${card} p-4 sm:p-5`} aria-labelledby="outcomes-title">
              <h2 id="outcomes-title" className="mb-3 text-lg font-bold">
                By the end of this session you will have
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
            {session.number === 4 && <Rubric />}
          </aside>
        </div>
      )}
    </div>
  );
}
