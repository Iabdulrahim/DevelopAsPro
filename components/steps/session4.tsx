"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitProjectAction } from "@/app/(course)/actions";
import { CHECKLISTS } from "@/lib/course";
import { lines, splitFeature } from "@/lib/parsers";
import { promptS4A } from "@/lib/prompts/session4";
import { val } from "@/lib/project-data";
import { buildPresentationContent, effectiveContent, highlightIndex, LIMITS } from "@/lib/presentation/content";
import { judgeQuestions, practiceGuide } from "@/lib/presentation/practice";
import { PRESENTATION_STYLES, TECH_LEVELS, type PresentationContent } from "@/lib/presentation/types";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { AlertIcon, CheckCircleIcon, DownloadIcon, ExternalIcon } from "../icons";
import { InfoCard } from "../InfoCard";
import { ProgressBar } from "../ProgressBar";
import { PromptCard } from "../PromptCard";
import { Rubric } from "../Rubric";
import { StatusBadge } from "../StatusBadge";
import { btn, card } from "../ui";
import { useStep } from "./StepContext";

const STYLE_HINTS: Record<string, string> = {
  Professional: "White slides, navy titles, orange accents",
  Modern: "Warm cream slides with bold blue accents",
  Minimal: "Clean white slides, very few decorations",
  Technology: "Dark navy slides with bright accents",
  Banking: "Calm sage slides with navy and green accents",
};

const TECH_HINTS: Record<string, string> = {
  Simple: "Explain the idea of Frontend → API → Database only",
  Balanced: "Mention your main API routes and tables",
  "More Technical": "List more routes and tables",
};

// 1 -------------------------------------------------------------------------
export function PresentationPreferences() {
  const { data, text, setMany, set, extras } = useStep();
  const filled = useRef(false);

  // Pre-fill once from saved project information (students never retype it).
  useEffect(() => {
    if (filled.current) return;
    filled.current = true;
    const defaults: Record<string, string> = {};
    if (!val(data, "presProjectName") && val(data, "projectName")) defaults.presProjectName = val(data, "projectName");
    if (!val(data, "presStudentName")) defaults.presStudentName = extras.displayName;
    if (!val(data, "presStyle")) defaults.presStyle = "Professional";
    if (!val(data, "presHighlight")) defaults.presHighlight = "1";
    if (!val(data, "presTechLevel")) defaults.presTechLevel = "Balanced";
    if (Object.keys(defaults).length) setMany(defaults);
  }, [data, extras.displayName, setMany]);

  const featureOpts = (["feature1", "feature2", "feature3"] as const).map((k, i) => ({
    value: String(i + 1),
    label: `Feature ${i + 1}: ${splitFeature(val(data, k)).name || "(not saved)"}`,
  }));

  return (
    <>
      <InfoCard tone="sage">
        <p>
          Your problem, user, solution, features, plan, backend and live URL are already saved — your slides will be written from
          them automatically. Just confirm the details below.
        </p>
      </InfoCard>
      <section className="space-y-5 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="Project Name" required value={text("presProjectName")} onChange={(v) => set("presProjectName", v)} maxLength={LIMITS.projectName} />
          <TextField label="Student Name" hint="As it should appear on your title slide." required value={text("presStudentName")} onChange={(v) => set("presStudentName", v)} maxLength={LIMITS.studentName} />
        </div>
        <TextField
          label="Project Tagline (optional)"
          hint="One short line that sells your idea."
          value={text("presTagline")}
          onChange={(v) => set("presTagline", v)}
          maxLength={LIMITS.tagline}
          placeholder="e.g. Save smarter, one goal at a time."
        />
        <ChoiceGroup
          label="Presentation Style"
          required
          options={PRESENTATION_STYLES.map((s) => ({ value: s, label: s, description: STYLE_HINTS[s] }))}
          value={text("presStyle")}
          onChange={(v) => set("presStyle", v)}
        />
        <ChoiceGroup
          label="Feature to Highlight"
          hint="This feature gets the spotlight on the features slide and in your live demo."
          required
          options={featureOpts}
          value={text("presHighlight")}
          onChange={(v) => set("presHighlight", v)}
        />
        <ChoiceGroup
          label="Technical Detail"
          required
          options={TECH_LEVELS.map((s) => ({ value: s, label: s, description: TECH_HINTS[s] }))}
          value={text("presTechLevel")}
          onChange={(v) => set("presTechLevel", v)}
        />
      </section>
    </>
  );
}

// 2 -------------------------------------------------------------------------
function SlideCard({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className={`${card} overflow-hidden`} aria-labelledby={`slide-${n}`}>
      <div className="flex items-center gap-3 border-b border-line bg-cream px-4 py-2.5 sm:px-5">
        <span aria-hidden="true" className="font-display rounded-control bg-navy px-2 pt-1 text-lg leading-6 font-extrabold text-orange">{String(n).padStart(2, "0")}</span>
        <h2 id={`slide-${n}`} className="font-bold">
          Slide {n} · {title}
        </h2>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PresentationContentStep() {
  const { data, set } = useStep();
  const content: PresentationContent = effectiveContent(data);
  const hi = highlightIndex(data);
  const edited = Boolean(data.presContent);

  function update(mutator: (c: PresentationContent) => void) {
    const next = structuredClone(content);
    mutator(next);
    set("presContent", next);
  }

  function reset() {
    if (window.confirm("Replace your edits with freshly generated content from your saved project?")) {
      set("presContent", buildPresentationContent(data));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-navy-soft">
          {edited ? "You have edited this content." : "Generated automatically from your saved project."} Keep every text short —
          slides are for keywords, you do the talking.
        </p>
        <button type="button" className={btn.ghost} onClick={reset}>
          Reset to generated content
        </button>
      </div>

      <SlideCard n={1} title="Title">
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-bold">Project</dt>
            <dd>{content.title.projectName}</dd>
          </div>
          <div>
            <dt className="font-bold">Student</dt>
            <dd>{content.title.studentName || "—"}</dd>
          </div>
          <div>
            <dt className="font-bold">Tagline</dt>
            <dd>{content.title.tagline || "—"}</dd>
          </div>
        </dl>
        <Link href="/session/4/presentation-preferences" className="text-sm font-semibold text-blue hover:underline">
          Change in Presentation Preferences
        </Link>
      </SlideCard>

      <SlideCard n={2} title="The Banking Problem">
        <TextArea label="Problem" value={content.problem.problem} onChange={(v) => update((c) => void (c.problem.problem = v))} maxLength={LIMITS.problem} rows={3} />
        <TextArea label="Target user" value={content.problem.targetUser} onChange={(v) => update((c) => void (c.problem.targetUser = v))} maxLength={LIMITS.targetUser} rows={2} />
        <TextArea
          label="Why the problem matters (optional)"
          hint="One sentence. Leave empty to hide it."
          value={content.problem.whyItMatters}
          onChange={(v) => update((c) => void (c.problem.whyItMatters = v))}
          maxLength={LIMITS.whyItMatters}
          rows={2}
        />
      </SlideCard>

      <SlideCard n={3} title="Our Solution">
        <TextArea label="Solution" value={content.solution.solution} onChange={(v) => update((c) => void (c.solution.solution = v))} maxLength={LIMITS.solution} rows={3} />
        <TextArea label="Why it is useful" value={content.solution.whyUseful} onChange={(v) => update((c) => void (c.solution.whyUseful = v))} maxLength={LIMITS.whyUseful} rows={3} />
      </SlideCard>

      <SlideCard n={4} title="Main Features">
        {content.features.map((f, i) => (
          <div key={i} className={`grid gap-3 rounded-control p-3 md:grid-cols-[1fr_2fr] ${i === hi ? "border-2 border-orange bg-orange-soft" : "border border-line"}`}>
            <TextField
              label={`Feature ${i + 1} name${i === hi ? " (highlighted)" : ""}`}
              value={f.name}
              onChange={(v) => update((c) => void (c.features[i].name = v))}
              maxLength={LIMITS.featureName}
            />
            <TextArea
              label="Short description"
              value={f.description}
              onChange={(v) => update((c) => void (c.features[i].description = v))}
              maxLength={LIMITS.featureDescription}
              rows={2}
            />
          </div>
        ))}
      </SlideCard>

      <SlideCard n={5} title="How the Application Works">
        <TextArea
          label="Pages (one per line, max 4)"
          value={content.howItWorks.pages.join("\n")}
          onChange={(v) => update((c) => void (c.howItWorks.pages = lines(v).slice(0, LIMITS.maxPages).map((p) => p.slice(0, LIMITS.page))))}
          rows={4}
        />
        <div className="grid gap-3 md:grid-cols-3">
          <TextArea label="Frontend" value={content.howItWorks.frontend} onChange={(v) => update((c) => void (c.howItWorks.frontend = v))} maxLength={LIMITS.layer} rows={3} />
          <TextArea label="API" value={content.howItWorks.api} onChange={(v) => update((c) => void (c.howItWorks.api = v))} maxLength={LIMITS.layer} rows={3} />
          <TextArea label="Database" value={content.howItWorks.database} onChange={(v) => update((c) => void (c.howItWorks.database = v))} maxLength={LIMITS.layer} rows={3} />
        </div>
      </SlideCard>

      <SlideCard n={6} title="Live Demo">
        <p className="text-sm">
          <strong>Live URL:</strong>{" "}
          {content.demo.url ? (
            <a href={content.demo.url} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-blue hover:underline">
              {content.demo.url}
            </a>
          ) : (
            <span className="text-danger">
              Not saved — add it in <Link href="/session/3/launch" className="font-semibold underline">Session 3 · Launch</Link>. The QR code needs it.
            </span>
          )}
        </p>
        <TextArea
          label="What you will demonstrate (one step per line, max 5)"
          value={content.demo.steps.join("\n")}
          onChange={(v) => update((c) => void (c.demo.steps = lines(v).slice(0, LIMITS.maxDemoSteps).map((s) => s.slice(0, LIMITS.demoStep))))}
          rows={5}
        />
      </SlideCard>

      <SlideCard n={7} title="AI in My Development Process">
        <div className="grid gap-3 md:grid-cols-2">
          <TextArea
            label="ChatGPT helped me… (one per line)"
            value={content.ai.chatgpt.join("\n")}
            onChange={(v) => update((c) => void (c.ai.chatgpt = lines(v).slice(0, LIMITS.maxAiBullets).map((s) => s.slice(0, LIMITS.aiBullet))))}
            rows={4}
          />
          <TextArea
            label="Codex helped me… (one per line)"
            value={content.ai.codex.join("\n")}
            onChange={(v) => update((c) => void (c.ai.codex = lines(v).slice(0, LIMITS.maxAiBullets).map((s) => s.slice(0, LIMITS.aiBullet))))}
            rows={4}
          />
        </div>
      </SlideCard>
    </>
  );
}

// 3 -------------------------------------------------------------------------
function filenameFrom(header: string | null): string {
  const utf8 = header?.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) return decodeURIComponent(utf8[1]);
  const plain = header?.match(/filename="?([^";]+)"?/i);
  return plain ? plain[1] : "QIIB_AI_Banking_Presentation.pptx";
}

export function GeneratePptx() {
  const { data } = useStep();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const generatedAt = val(data, "presentationGeneratedAt");
  const content = effectiveContent(data);

  async function generate() {
    setState("working");
    setMessage(null);
    try {
      const res = await fetch("/api/presentation", { method: "GET", cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "The presentation could not be generated.");
      }
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = filenameFrom(res.headers.get("Content-Disposition"));
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
      setState("done");
      setMessage(`Downloaded ${a.download}`);
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "The presentation could not be generated.");
    }
  }

  const slides = [
    "Title",
    "The Banking Problem",
    "Our Solution",
    "Main Features",
    "How the Application Works",
    "Live Demo (with QR code)",
    "AI in My Development Process",
  ];

  return (
    <>
      <section className="bg-gradient-navy relative overflow-hidden rounded-card p-5 text-white shadow-card sm:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/chevron-solid.png" alt="" aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-6 hidden h-40 opacity-90 sm:block" />
        <h2 className="text-xl font-bold">{content.title.projectName}</h2>
        <p className="mt-1 text-white/80">
          {content.title.studentName} · {val(data, "presStyle") || "Professional"} style · highlight:{" "}
          {content.features[highlightIndex(data)]?.name}
        </p>
        <ol className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2 sm:pr-40">
          {slides.map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="font-display font-bold text-orange">{String(i + 1).padStart(2, "0")}</span> {s}
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary} onClick={generate} disabled={state === "working"}>
            <DownloadIcon className="size-4" />
            {state === "working" ? "Generating…" : generatedAt ? "Generate & download again" : "Generate & Download PowerPoint"}
          </button>
          <p role="status" aria-live="polite" className="text-sm text-white/90">
            {state === "working" ? "Building your slides…" : message}
          </p>
        </div>
      </section>

      {state === "error" && (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-danger bg-white p-4 text-sm font-medium text-danger">
          <AlertIcon className="mt-0.5 size-5 shrink-0" /> {message} Please try again. If it keeps failing, tell your instructor.
        </p>
      )}

      {!content.demo.url && (
        <InfoCard tone="orange">
          <p>
            No live URL is saved yet, so the demo slide will not have a QR code.{" "}
            <Link href="/session/3/launch" className="font-semibold text-blue hover:underline">
              Add your Vercel URL
            </Link>
            .
          </p>
        </InfoCard>
      )}

      <InfoCard>
        {generatedAt ? (
          <p className="flex items-center gap-2">
            <CheckCircleIcon className="size-5 text-navy" />
            Last generated on {new Date(generatedAt).toLocaleString()}. Changed something? Generate it again.
          </p>
        ) : (
          <p>Open the downloaded file in PowerPoint, Keynote or Google Slides and check every slide before presenting.</p>
        )}
        <p className="mt-2 text-sm text-navy-soft">
          Want to change the text? Edit it in{" "}
          <Link href="/session/4/presentation-content" className="font-semibold text-blue hover:underline">
            Presentation Content
          </Link>{" "}
          and generate again.
        </p>
      </InfoCard>
    </>
  );
}

// 4 -------------------------------------------------------------------------
export function Practice() {
  const { data, list, set } = useStep();
  const guide = practiceGuide(data);
  const questions = judgeQuestions(data);
  return (
    <>
      <InfoCard title="Your practice guide">
        <ol className="space-y-3">
          {guide.map((g, i) => (
            <li key={g.title} className="flex gap-3">
              <span aria-hidden="true" className="font-display flex size-7 shrink-0 items-center justify-center rounded-full bg-navy pt-0.5 font-bold text-orange">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-bold">{g.title}</p>
                <p className="break-words text-sm text-navy-soft">{g.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </InfoCard>

      <InfoCard title="Possible judge questions">
        <p className="mb-3 text-sm text-navy-soft">Say your answer out loud first, then open the hint.</p>
        <ul className="space-y-2">
          {questions.map((q) => (
            <li key={q.question}>
              <details className="rounded-control border border-line p-3 open:bg-sage-soft">
                <summary className="cursor-pointer font-semibold break-words">{q.question}</summary>
                <p className="mt-2 break-words text-sm">
                  <strong>Hint:</strong> {q.hint}
                </p>
              </details>
            </li>
          ))}
        </ul>
      </InfoCard>

      <PromptCard
        code="S4-A"
        title="Optional: Rehearse with a ChatGPT Judge"
        description="ChatGPT plays a competition judge, asks you one question at a time and gives feedback on your answers."
        prompt={promptS4A(data)}
        tool="chatgpt"
        destination="Paste this into a NEW ChatGPT conversation and answer as if you were on stage."
      />

      <Checklist legend="Practice checklist" items={CHECKLISTS.practice} value={list("practiceChecklist")} onChange={(v) => set("practiceChecklist", v)} />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function Submit() {
  const { data, extras } = useStep();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const content = effectiveContent(data);
  const url = val(data, "vercelUrl");
  const generatedAt = val(data, "presentationGeneratedAt");

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await submitProjectAction().catch(() => null);
    setBusy(false);
    if (res?.ok) router.refresh();
    else setError(res && "error" in res ? res.error : "Submission failed. Check your connection and try again.");
  }

  const rows: [string, React.ReactNode][] = [
    ["Student", content.title.studentName || extras.displayName],
    ["Project Name", content.title.projectName],
    ["Problem", val(data, "bankingProblem") || "—"],
    ["Solution", val(data, "solution") || "—"],
    [
      "3 Main Features",
      <ol key="f" className="list-decimal space-y-0.5 pl-5">
        {content.features.map((f, i) => (
          <li key={i}>
            <strong>{f.name}</strong>
            {f.description ? ` — ${f.description}` : ""}
          </li>
        ))}
      </ol>,
    ],
    [
      "Live Project URL",
      url ? (
        <a key="u" href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all font-semibold text-blue hover:underline">
          {url} <ExternalIcon className="size-3.5 shrink-0" />
        </a>
      ) : (
        <span className="text-danger">Not saved</span>
      ),
    ],
    ["Presentation Generated", generatedAt ? `Yes — ${new Date(generatedAt).toLocaleString()}` : <span className="text-danger">Not yet</span>],
  ];

  return (
    <>
      {extras.submittedAt && (
        <section className="bg-gradient-navy relative flex flex-col gap-4 overflow-hidden rounded-card p-5 text-white shadow-card sm:flex-row sm:items-center sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mascot-flag.png" alt="" aria-hidden="true" className="h-28 w-auto self-center sm:h-32" />
          <div>
            <p className="flex flex-wrap items-center gap-2">
              <StatusBadge onDark status="completed" label="Submitted" />
              {extras.updatedAfterSubmission && <StatusBadge onDark status="in-progress" label="Updated after submission" />}
            </p>
            <h2 className="mt-2 text-2xl font-bold">Well done — your project is submitted!</h2>
            <p className="mt-1 text-white/85">
              Submitted on {new Date(extras.submittedAt).toLocaleString()}.
              {extras.updatedAfterSubmission
                ? " You changed your project after submitting — submit again so the judges see the latest version."
                : " You can still reopen any step; if you change something, submit again."}
            </p>
          </div>
        </section>
      )}

      <section className={`${card} p-4 sm:p-5`} aria-labelledby="summary-title">
        <h2 id="summary-title" className="mb-3 text-lg font-bold">
          Final summary
        </h2>
        <dl className="divide-y divide-line">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
              <dt className="text-sm font-bold text-navy-soft">{label}</dt>
              <dd className="min-w-0 break-words text-[0.95rem]">{value}</dd>
            </div>
          ))}
          <div className="grid gap-1 py-2.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
            <dt className="text-sm font-bold text-navy-soft">Course Progress</dt>
            <dd>
              <ProgressBar percent={extras.percent} label={`${extras.completedSteps} of ${extras.totalSteps} steps`} />
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={submit} disabled={busy} className={btn.primary}>
            <CheckCircleIcon className="size-4" />
            {busy ? "Submitting…" : extras.submittedAt ? "Submit again" : "Submit My Project"}
          </button>
          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
        </div>
      </section>

      <Rubric />
    </>
  );
}
