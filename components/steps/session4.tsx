"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitProjectAction } from "@/app/(course)/actions";
import { checklistItems } from "@/lib/course";
import { formatDateTime } from "@/lib/i18n/config";
import { lines, splitFeature } from "@/lib/parsers";
import { val } from "@/lib/project-data";
import { buildPresentationContent, effectiveContent, highlightIndex, LIMITS } from "@/lib/presentation/content";
import { judgeQuestions, practiceGuide } from "@/lib/presentation/practice";
import { PRESENTATION_STYLES, TECH_LEVELS, type PresentationContent } from "@/lib/presentation/types";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, DownloadIcon, ExternalIcon } from "../icons";
import { InfoCard } from "../InfoCard";
import { ProgressBar } from "../ProgressBar";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { Rubric } from "../Rubric";
import { StatusBadge } from "../StatusBadge";
import { btn, card } from "../ui";
import { useStep } from "./StepContext";

// 1 -------------------------------------------------------------------------
export function PresentationPreferences() {
  const { m } = useI18n();
  const { data, text, setMany, set, extras } = useStep();
  const t = m.s4.prefs;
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
    label: m.s2.featureOption(i + 1, splitFeature(val(data, k)).name || m.s2.notSaved),
  }));

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <section className="space-y-5 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label={m.fields.presProjectName} required value={text("presProjectName")} onChange={(v) => set("presProjectName", v)} maxLength={LIMITS.projectName} />
          <TextField
            label={m.fields.presStudentName}
            hint={t.studentHint}
            required
            value={text("presStudentName")}
            onChange={(v) => set("presStudentName", v)}
            maxLength={LIMITS.studentName}
          />
        </div>
        <TextField
          label={t.tagline}
          hint={t.taglineHint}
          value={text("presTagline")}
          onChange={(v) => set("presTagline", v)}
          maxLength={LIMITS.tagline}
          placeholder={t.taglinePlaceholder}
        />
        <ChoiceGroup
          label={m.fields.presStyle}
          required
          options={PRESENTATION_STYLES.map((s) => ({ value: s, label: m.s4.styleOptions[s].label, description: m.s4.styleOptions[s].hint }))}
          value={text("presStyle")}
          onChange={(v) => set("presStyle", v)}
        />
        <ChoiceGroup
          label={m.fields.presHighlight}
          hint={t.highlightHint}
          required
          options={featureOpts}
          value={text("presHighlight")}
          onChange={(v) => set("presHighlight", v)}
        />
        <ChoiceGroup
          label={m.fields.presTechLevel}
          required
          options={TECH_LEVELS.map((s) => ({ value: s, label: m.s4.techOptions[s].label, description: m.s4.techOptions[s].hint }))}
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
        <span aria-hidden="true" className="font-display rounded-control bg-navy px-2 pt-1 text-lg leading-6 font-extrabold text-orange">
          {String(n).padStart(2, "0")}
        </span>
        <h2 id={`slide-${n}`} className="font-bold">
          {title}
        </h2>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PresentationContentStep() {
  const { m, locale } = useI18n();
  const { data, setMany } = useStep();
  const t = m.s4.content;
  const content: PresentationContent = effectiveContent(data, locale);
  const hi = highlightIndex(data);
  const edited = Boolean(data.presContent);
  const otherLanguage = edited && val(data, "presContentLang") && val(data, "presContentLang") !== locale;

  function update(mutator: (c: PresentationContent) => void) {
    const next = structuredClone(content);
    mutator(next);
    setMany({ presContent: next, presContentLang: locale });
  }

  function reset() {
    if (window.confirm(t.resetConfirm)) setMany({ presContent: buildPresentationContent(data, locale), presContentLang: locale });
  }

  const slide = (i: number) => t.slide(i + 1, t.slides[i]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-navy-soft">
          {edited ? t.edited : t.generated} {t.keepShort}
        </p>
        <button type="button" className={btn.ghost} onClick={reset}>
          {t.reset}
        </button>
      </div>
      {otherLanguage && (
        <p role="status" className="flex items-start gap-2 rounded-card border-2 border-orange bg-white p-4 text-sm">
          <AlertIcon className="mt-0.5 size-5 shrink-0 text-orange-deep" />
          {t.otherLanguage}
        </p>
      )}

      <SlideCard n={1} title={slide(0)}>
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-bold">{t.project}</dt>
            <dd dir="auto" className="text-start">
              {content.title.projectName}
            </dd>
          </div>
          <div>
            <dt className="font-bold">{t.student}</dt>
            <dd dir="auto" className="text-start">
              {content.title.studentName || "—"}
            </dd>
          </div>
          <div>
            <dt className="font-bold">{t.tagline}</dt>
            <dd dir="auto" className="text-start">
              {content.title.tagline || "—"}
            </dd>
          </div>
        </dl>
        <Link href="/courses/qiib/session/4/presentation-preferences" className="text-sm font-semibold text-blue hover:underline">
          {t.changeInPrefs}
        </Link>
      </SlideCard>

      <SlideCard n={2} title={slide(1)}>
        <TextArea label={t.problem} value={content.problem.problem} onChange={(v) => update((c) => void (c.problem.problem = v))} maxLength={LIMITS.problem} rows={3} />
        <TextArea label={t.targetUser} value={content.problem.targetUser} onChange={(v) => update((c) => void (c.problem.targetUser = v))} maxLength={LIMITS.targetUser} rows={2} />
        <TextArea
          label={t.why}
          hint={t.whyHint}
          value={content.problem.whyItMatters}
          onChange={(v) => update((c) => void (c.problem.whyItMatters = v))}
          maxLength={LIMITS.whyItMatters}
          rows={2}
        />
      </SlideCard>

      <SlideCard n={3} title={slide(2)}>
        <TextArea label={t.solution} value={content.solution.solution} onChange={(v) => update((c) => void (c.solution.solution = v))} maxLength={LIMITS.solution} rows={3} />
        <TextArea label={t.useful} value={content.solution.whyUseful} onChange={(v) => update((c) => void (c.solution.whyUseful = v))} maxLength={LIMITS.whyUseful} rows={3} />
      </SlideCard>

      <SlideCard n={4} title={slide(3)}>
        {content.features.map((f, i) => (
          <div key={i} className={`grid gap-3 rounded-control p-3 md:grid-cols-[1fr_2fr] ${i === hi ? "border-2 border-orange bg-orange-soft" : "border border-line"}`}>
            <TextField label={t.featureName(i + 1, i === hi)} value={f.name} onChange={(v) => update((c) => void (c.features[i].name = v))} maxLength={LIMITS.featureName} />
            <TextArea
              label={t.featureDescription}
              value={f.description}
              onChange={(v) => update((c) => void (c.features[i].description = v))}
              maxLength={LIMITS.featureDescription}
              rows={2}
            />
          </div>
        ))}
      </SlideCard>

      <SlideCard n={5} title={slide(4)}>
        <TextArea
          label={t.pages}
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

      <SlideCard n={6} title={slide(5)}>
        <p className="text-sm">
          <strong>{t.liveUrl}</strong>{" "}
          {content.demo.url ? (
            <a href={content.demo.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="break-all font-semibold text-blue hover:underline">
              {content.demo.url}
            </a>
          ) : (
            <span className="text-danger">
              <Rich text={t.noUrl} />
            </span>
          )}
        </p>
        <TextArea
          label={t.demo}
          value={content.demo.steps.join("\n")}
          onChange={(v) => update((c) => void (c.demo.steps = lines(v).slice(0, LIMITS.maxDemoSteps).map((s) => s.slice(0, LIMITS.demoStep))))}
          rows={5}
        />
      </SlideCard>

      <SlideCard n={7} title={slide(6)}>
        <div className="grid gap-3 md:grid-cols-2">
          <TextArea
            label={t.chatgpt}
            value={content.ai.chatgpt.join("\n")}
            onChange={(v) => update((c) => void (c.ai.chatgpt = lines(v).slice(0, LIMITS.maxAiBullets).map((s) => s.slice(0, LIMITS.aiBullet))))}
            rows={4}
          />
          <TextArea
            label={t.codex}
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
  const { m, locale } = useI18n();
  const { data } = useStep();
  const router = useRouter();
  const t = m.s4.generate;
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const generatedAt = val(data, "presentationGeneratedAt");
  const content = effectiveContent(data, locale);
  const styleLabel = m.s4.styleOptions[val(data, "presStyle") || "Professional"]?.label ?? val(data, "presStyle");

  async function generate() {
    setState("working");
    setMessage(null);
    try {
      const res = await fetch("/api/presentation", { method: "GET", cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? t.failed);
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
      setMessage(t.downloaded(a.download));
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : t.failed);
    }
  }

  return (
    <>
      <section className="bg-gradient-navy relative overflow-hidden rounded-card p-5 text-white shadow-card sm:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/chevron-solid.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -end-4 -bottom-6 hidden h-40 opacity-90 sm:block rtl:-scale-x-100"
        />
        <h2 dir="auto" className="text-start text-xl font-bold">
          {content.title.projectName}
        </h2>
        <p className="mt-1 text-white/80">{t.meta(content.title.studentName, styleLabel, content.features[highlightIndex(data)]?.name ?? "")}</p>
        <ol className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2 sm:pe-40">
          {t.slides.map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="font-display font-bold text-orange">{String(i + 1).padStart(2, "0")}</span> {s}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-white/75">{t.languageNote}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary} onClick={generate} disabled={state === "working"}>
            <DownloadIcon className="size-4" />
            {state === "working" ? t.working : generatedAt ? t.again : t.button}
          </button>
          <p role="status" aria-live="polite" className="text-sm text-white/90">
            {state === "working" ? t.building : message}
          </p>
        </div>
      </section>

      {state === "error" && (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-danger bg-white p-4 text-sm font-medium text-danger">
          <AlertIcon className="mt-0.5 size-5 shrink-0" /> {message} {t.failedSuffix}
        </p>
      )}

      {!content.demo.url && (
        <InfoCard tone="orange">
          <p>
            <Rich text={t.noUrl} />
          </p>
        </InfoCard>
      )}

      <InfoCard>
        {generatedAt ? (
          <p className="flex items-center gap-2">
            <CheckCircleIcon className="size-5 shrink-0 text-navy" />
            <span suppressHydrationWarning>{t.lastGenerated(formatDateTime(generatedAt, locale))}</span>
          </p>
        ) : (
          <p>{t.openCheck}</p>
        )}
        <p className="mt-2 text-sm text-navy-soft">
          <Rich text={t.editHint} />
        </p>
      </InfoCard>
    </>
  );
}

// 4 -------------------------------------------------------------------------
export function Practice() {
  const { m, locale, prompts } = useI18n();
  const { data, list, set } = useStep();
  const t = m.s4.practice;
  const guide = practiceGuide(data, locale);
  const questions = judgeQuestions(data, locale);
  return (
    <>
      <InfoCard title={t.guide}>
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

      <InfoCard title={t.questions}>
        <p className="mb-3 text-sm text-navy-soft">{t.questionsIntro}</p>
        <ul className="space-y-2">
          {questions.map((q) => (
            <li key={q.question}>
              <details className="rounded-control border border-line p-3 open:bg-sage-soft">
                <summary className="cursor-pointer font-semibold break-words">{q.question}</summary>
                <p className="mt-2 break-words text-sm">
                  <strong>{t.hint}</strong> {q.hint}
                </p>
              </details>
            </li>
          ))}
        </ul>
      </InfoCard>

      <PromptCard code="S4-A" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S4A(data)} tool="chatgpt" destination={t.destination} />

      <Checklist legend={t.checklist} items={checklistItems("practice", m)} value={list("practiceChecklist")} onChange={(v) => set("practiceChecklist", v)} />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function Submit() {
  const { m, locale } = useI18n();
  const { data, extras } = useStep();
  const router = useRouter();
  const t = m.s4.submit;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const content = effectiveContent(data, locale);
  const url = val(data, "vercelUrl");
  const generatedAt = val(data, "presentationGeneratedAt");

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await submitProjectAction("qiib").catch(() => null);
    setBusy(false);
    if (res?.ok) router.refresh();
    else setError(res && "error" in res ? res.error : t.failed);
  }

  const own = (text: string) => (
    <span dir="auto" className="block text-start">
      {text}
    </span>
  );

  const rows: [string, React.ReactNode][] = [
    [t.student, own(content.title.studentName || extras.displayName)],
    [t.projectName, own(content.title.projectName)],
    [t.problem, own(val(data, "bankingProblem") || "—")],
    [t.solution, own(val(data, "solution") || "—")],
    [
      t.features,
      <ol key="f" className="list-decimal space-y-0.5 ps-5">
        {content.features.map((f, i) => (
          <li key={i} dir="auto" className="text-start">
            <strong>{f.name}</strong>
            {f.description ? ` — ${f.description}` : ""}
          </li>
        ))}
      </ol>,
    ],
    [
      t.url,
      url ? (
        <a
          key="u"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          dir="ltr"
          className="inline-flex items-center gap-1 break-all font-semibold text-blue hover:underline"
        >
          {url} <ExternalIcon className="size-3.5 shrink-0" />
        </a>
      ) : (
        <span className="text-danger">{t.notSaved}</span>
      ),
    ],
    [
      t.generated,
      generatedAt ? <span suppressHydrationWarning>{t.yes(formatDateTime(generatedAt, locale))}</span> : <span className="text-danger">{t.notYet}</span>,
    ],
  ];

  return (
    <>
      {extras.submittedAt && (
        <section className="bg-gradient-navy relative flex flex-col gap-4 overflow-hidden rounded-card p-5 text-white shadow-card sm:flex-row sm:items-center sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mascot-flag.png" alt="" aria-hidden="true" className="h-28 w-auto self-center sm:h-32" />
          <div>
            <p className="flex flex-wrap items-center gap-2">
              <StatusBadge onDark status="completed" label={m.status.submitted} />
              {extras.updatedAfterSubmission && <StatusBadge onDark status="in-progress" label={m.status.updatedAfterSubmission} />}
            </p>
            <h2 className="mt-2 text-2xl font-bold">{t.title}</h2>
            <p className="mt-1 text-white/85" suppressHydrationWarning>
              {t.submittedOn(formatDateTime(extras.submittedAt, locale))}
              {extras.updatedAfterSubmission ? t.updatedNote : t.reopenNote}
            </p>
          </div>
        </section>
      )}

      <section className={`${card} p-4 sm:p-5`} aria-labelledby="summary-title">
        <h2 id="summary-title" className="mb-3 text-lg font-bold">
          {t.summary}
        </h2>
        <dl className="divide-y divide-line">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
              <dt className="text-sm font-bold text-navy-soft">{label}</dt>
              <dd className="min-w-0 break-words text-[0.95rem]">{value}</dd>
            </div>
          ))}
          <div className="grid gap-1 py-2.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
            <dt className="text-sm font-bold text-navy-soft">{t.progress}</dt>
            <dd>
              <ProgressBar percent={extras.percent} label={t.stepsProgress(extras.completedSteps, extras.totalSteps)} />
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={submit} disabled={busy} className={btn.primary}>
            <CheckCircleIcon className="size-4" />
            {busy ? t.submitting : extras.submittedAt ? t.again : t.submit}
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
