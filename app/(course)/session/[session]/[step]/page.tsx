import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, LockIcon } from "@/components/icons";
import { StepRail } from "@/components/StepRail";
import { StepShell } from "@/components/steps/StepShell";
import { btn } from "@/components/ui";
import { adjacentSteps, getSession, getStepBySlug, stepHref } from "@/lib/course";
import { loadCourseState } from "@/lib/course-state";
import { updatedAfterSubmission } from "@/lib/project";

export async function generateMetadata({ params }: PageProps<"/session/[session]/[step]">): Promise<Metadata> {
  const { session, step } = await params;
  const s = getStepBySlug(Number(session), step);
  return { title: s ? `Step ${s.label}: ${s.title}` : "Step" };
}

export default async function StepPage({ params }: PageProps<"/session/[session]/[step]">) {
  const { session: rawSession, step: slug } = await params;
  const session = getSession(Number(rawSession));
  const step = session ? getStepBySlug(session.number, slug) : undefined;
  if (!session || !step) notFound();

  const { user, project, progress } = await loadCourseState();
  const state = progress.steps[step.id];
  const sessionProgress = progress.sessions[session.number - 1];

  if (!state.accessible) {
    const current = progress.currentStep;
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <section className="rounded-card border border-sage bg-sage-soft p-6 text-center sm:p-8">
          <LockIcon className="mx-auto size-8" />
          <h1 className="mt-2 text-2xl font-bold">
            Step {step.label}: {step.title} is locked
          </h1>
          <p className="mt-2 text-navy-soft">Steps open in order, so every prompt can use what you saved before.</p>
          {current && (
            <Link href={stepHref(current)} className={`${btn.primary} mt-5`}>
              Go to Step {current.label}: {current.title} <ArrowRightIcon className="size-4" />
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
        sessionTitle: session.title,
        label: step.label,
        title: step.title,
        summary: step.summary,
        output: step.output,
        fields: step.fields,
      }}
      savedData={project.data}
      completed={state.completed}
      prevHref={prev ? stepHref(prev) : undefined}
      nextTitle={next?.title}
      extras={{
        displayName: user.displayName,
        submittedAt: project.submittedAt,
        updatedAfterSubmission: updatedAfterSubmission(project),
        percent: progress.percent,
        completedSteps: progress.done,
        totalSteps: progress.total,
      }}
      rail={<StepRail session={sessionProgress} activeId={step.id} />}
    />
  );
}
