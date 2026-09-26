import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, LockIcon } from "@/components/icons";
import { StepRail } from "@/components/StepRail";
import { StepShell } from "@/components/steps/StepShell";
import { btn } from "@/components/ui";
import { adjacentSteps, getStepBySlug, isSessionNumber, stepHref, stepText } from "@/lib/course";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { updatedAfterSubmission } from "@/lib/project";

export async function generateMetadata({ params }: PageProps<"/session/[session]/[step]">): Promise<Metadata> {
  const { session, step } = await params;
  const { m } = await getI18n();
  const s = getStepBySlug(Number(session), step);
  return { title: s ? m.meta.step(s.label, stepText(s, m).title) : m.meta.notFound };
}

export default async function StepPage({ params }: PageProps<"/session/[session]/[step]">) {
  const { session: rawSession, step: slug } = await params;
  const n = Number(rawSession);
  const step = isSessionNumber(n) ? getStepBySlug(n, slug) : undefined;
  if (!isSessionNumber(n) || !step) notFound();

  const { user, project, progress } = await loadCourseState();
  const { m } = await getI18n();
  const state = progress.steps[step.id];
  const text = stepText(step, m);

  if (!state.accessible) {
    const current = progress.currentStep;
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <section className="rounded-card border border-sage bg-sage-soft p-6 text-center sm:p-8">
          <LockIcon className="mx-auto size-8" />
          <h1 className="mt-2 text-2xl font-bold">{m.stepPage.lockedTitle(step.label, text.title)}</h1>
          <p className="mt-2 text-navy-soft">{m.stepPage.lockedText}</p>
          {current && (
            <Link href={stepHref(current)} className={`${btn.primary} mt-5`}>
              {m.stepPage.goTo(current.label, stepText(current, m).title)} <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </section>
      </div>
    );
  }

  const { prev, next } = adjacentSteps(step.id);
  return (
    <StepShell
      key={step.id}
      step={{
        id: step.id,
        session: step.session,
        sessionTitle: m.course.sessions[n].title,
        label: step.label,
        title: text.title,
        summary: text.summary,
        output: text.output,
        fields: step.fields,
      }}
      savedData={project.data}
      completed={state.completed}
      prevHref={prev ? stepHref(prev) : undefined}
      nextTitle={next ? stepText(next, m).title : undefined}
      extras={{
        displayName: user.displayName,
        submittedAt: project.submittedAt,
        updatedAfterSubmission: updatedAfterSubmission(project),
        percent: progress.percent,
        completedSteps: progress.done,
        totalSteps: progress.total,
      }}
      rail={<StepRail session={progress.sessions[n - 1]} activeId={step.id} m={m} />}
    />
  );
}
