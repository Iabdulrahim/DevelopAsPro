import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, LockIcon } from "@/components/icons";
import { StepRail } from "@/components/StepRail";
import { StepShell } from "@/components/steps/StepShell";
import { btn } from "@/components/ui";
import { adjacentSteps, courseHref, courseName, getStepBySlug, isCourseId, stepHref, stepText, unitHref, unitText } from "@/lib/courses";
import { updatedAfterSubmission } from "@/lib/course-projects";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/courses/[course]/session/[session]/[step]">): Promise<Metadata> {
  const { course, session, step } = await params;
  const { m } = await getI18n();
  const s = isCourseId(course) ? getStepBySlug(course, Number(session), step) : undefined;
  return { title: s ? m.meta.step(s.label, stepText(s, m).title) : m.meta.notFound };
}

export default async function StepPage({ params }: PageProps<"/courses/[course]/session/[session]/[step]">) {
  const { course: courseParam, session: rawSession, step: slug } = await params;
  const { user, course, project, progress } = await loadCourseState(courseParam);
  const n = Number(rawSession);
  const step = getStepBySlug(course.id, n, slug);
  if (!step) notFound();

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

  const { prev, next } = adjacentSteps(step);
  const unit = progress.sessions.find((s) => s.number === n)!;
  return (
    <StepShell
      key={step.id}
      step={{
        id: step.id,
        course: course.id,
        session: step.session,
        unitLabel: m.units[course.id].label(n),
        sessionTitle: unitText(course.id, n, m).title,
        label: step.label,
        title: text.title,
        summary: text.summary,
        output: text.output,
        fields: step.fields,
        ownCompletion: Boolean(step.ownCompletion),
      }}
      crumbs={{ courseName: courseName(course.id, m).name, courseHref: courseHref(course.id), unitHref: unitHref(course.id, n) }}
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
      rail={<StepRail course={course.id} session={unit} activeId={step.id} m={m} />}
    />
  );
}
