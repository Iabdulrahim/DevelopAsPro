"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitProjectAction } from "@/app/(course)/actions";
import { ABP_CHECKLISTS, abpChecklistItems } from "@/lib/abp/course";
import { abpText, appFeatures, getApiPlan, getIdea, getPages, getSchema } from "@/lib/abp/data";
import { designStatus } from "@/lib/abp/designs";
import { formatDateTime } from "@/lib/i18n/config";
import { effectiveAbpPresentation, buildAbpPresentation } from "@/lib/presentation/abp-content";
import { ABP_PRES_LIMITS as L, ABP_PRESENTATION_STYLES, type AbpPresContent } from "@/lib/presentation/abp-types";
import { isValidProjectUrl, normaliseProjectUrl } from "@/lib/validation";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { ListField } from "../FormBlocks";
import { useI18n } from "../I18nProvider";
import { AlertIcon, ArrowRightIcon, CheckCircleIcon, CheckIcon, DownloadIcon, ExternalIcon } from "../icons";
import { InfoCard } from "../InfoCard";
import { ProgressBar } from "../ProgressBar";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { StatusBadge } from "../StatusBadge";
import { btn, card } from "../ui";
import { useAbpStep } from "../steps/StepContext";
import { downloadFromApi } from "./download";

// 5.1 -----------------------------------------------------------------------
export function SelfTest() {
  const { m } = useI18n();
  const { list, set, text } = useAbpStep();
  const t = m.abp.selfTest;
  const passed = list("selfTest").length;
  const total = ABP_CHECKLISTS.selfTest.length;
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <Checklist legend={t.checklist} items={abpChecklistItems("selfTest", m)} value={list("selfTest")} onChange={(v) => set("selfTest", v)} />
      <TextArea
        label={t.notes}
        hint={passed < total ? t.notesFailing(total - passed) : t.notesAllPassed}
        required={passed < total}
        value={text("selfTestNotes")}
        onChange={(v) => set("selfTestNotes", v)}
        maxLength={2000}
        rows={4}
      />
    </>
  );
}

// 5.2 -----------------------------------------------------------------------
export function TestImprove() {
  const { m, abp } = useI18n();
  const { data, text, list, set } = useAbpStep();
  const t = m.abp.testImprove;
  const fields = [
    ["testBugs", t.bugs],
    ["testConfusing", t.confusing],
    ["testMissing", t.missing],
    ["testImprovements", t.improvements],
  ] as const;
  const any = fields.some(([k]) => text(k).trim());
  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <section className={`${card} grid gap-4 p-4 sm:p-5 md:grid-cols-2`}>
        {fields.map(([k, label]) => (
          <TextArea key={k} label={label} value={text(k)} onChange={(v) => set(k, v)} maxLength={800} rows={4} placeholder={t.placeholder} />
        ))}
      </section>
      {any ? (
        <PromptCard code="ABP-5A" title={t.promptTitle} description={t.promptDescription} prompt={abp.A5A(data)} tool="codex" destination={m.abp.destinations.codex} />
      ) : (
        <p className="text-sm text-navy-soft">{t.writeFirst}</p>
      )}
      <Checklist legend={t.checklist} items={abpChecklistItems("fix", m)} value={list("fixChecklist")} onChange={(v) => set("fixChecklist", v)} />
    </>
  );
}

// 5.3 -----------------------------------------------------------------------
export function Deploy() {
  const { m, abp } = useI18n();
  const { data, text, list, set } = useAbpStep();
  const t = m.abp.deploy;
  const raw = text("liveUrl");
  const url = normaliseProjectUrl(raw);
  const valid = isValidProjectUrl(url);
  return (
    <>
      <InfoCard>
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label={t.pathLabel}>
          {t.path.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="rounded-control bg-navy px-3 py-1.5 text-white">{s}</span>
              {i < t.path.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
        <ol className="mt-3 list-decimal space-y-1 ps-5 text-sm">
          {t.steps.map((s) => (
            <li key={s}>
              <Rich text={s} />
            </li>
          ))}
        </ol>
      </InfoCard>
      <InfoCard tone="orange">
        <p>
          <Rich text={t.privateNote} />
        </p>
      </InfoCard>
      <PromptCard code="ABP-5B" title={t.promptTitle} description={t.promptDescription} prompt={abp.A5B(data)} tool="codex" destination={m.abp.destinations.codex} />
      <Checklist legend={t.deployChecklist} items={abpChecklistItems("deploy", m)} value={list("deployChecklist")} onChange={(v) => set("deployChecklist", v)} />
      <section className={`${card} space-y-3 p-4 sm:p-5`}>
        <TextField
          label={t.urlLabel}
          hint={t.urlHint}
          required
          type="url"
          inputMode="url"
          value={raw}
          onChange={(v) => set("liveUrl", v)}
          maxLength={300}
          placeholder="https://my-app.vercel.app"
          error={raw.trim() && !valid ? t.urlInvalid : undefined}
        />
        {valid && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <CheckIcon className="size-4" /> {t.valid}
            </p>
            <a href={url} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
              {t.open} <ExternalIcon className="size-4" />
              <span className="sr-only">{m.common.opensNewTab}</span>
            </a>
          </div>
        )}
      </section>
      <Checklist legend={t.launchChecklist} items={abpChecklistItems("launch", m)} value={list("launchChecklist")} onChange={(v) => set("launchChecklist", v)} />
    </>
  );
}

// 5.4 -----------------------------------------------------------------------
function SlideCard({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className={`${card} overflow-hidden`} aria-labelledby={`abp-slide-${n}`}>
      <div className="flex items-center gap-3 border-b border-line bg-cream px-4 py-2.5 sm:px-5">
        <span aria-hidden="true" className="font-display rounded-control bg-navy px-2 pt-1 text-lg leading-6 font-extrabold text-orange">
          {String(n).padStart(2, "0")}
        </span>
        <h2 id={`abp-slide-${n}`} className="font-bold">
          {title}
        </h2>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function Presentation() {
  const { m, locale, abp } = useI18n();
  const { data, text, set, setMany, extras } = useAbpStep();
  const router = useRouter();
  const t = m.abp.present;
  const filled = useRef(false);
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  // Pre-fill once from saved information (students never retype it).
  useEffect(() => {
    if (filled.current) return;
    filled.current = true;
    const defaults: Record<string, string> = {};
    if (!abpText(data, "presAppName") && getIdea(data)?.appName) defaults.presAppName = getIdea(data)!.appName;
    if (!abpText(data, "presStudentName")) defaults.presStudentName = extras.displayName;
    if (!abpText(data, "presStyle")) defaults.presStyle = "Professional";
    if (Object.keys(defaults).length) setMany(defaults);
  }, [data, extras.displayName, setMany]);

  const content = effectiveAbpPresentation(data, locale);
  const edited = Boolean(data.presContent);
  const approvedDesigns = getPages(data)
    .slice(0, 3)
    .filter((p) => ["approved", "review"].includes(designStatus(data, p.id))).length;
  const update = (mutator: (c: AbpPresContent) => void) => {
    const next = structuredClone(content);
    mutator(next);
    set("presContent", next);
  };

  async function generate() {
    setState("working");
    setMessage(null);
    try {
      const name = await downloadFromApi("/api/abp/presentation", "ABP_Presentation.pptx", t.failed);
      setState("done");
      setMessage(t.downloaded(name));
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : t.failed);
    }
  }

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <section className={`${card} space-y-4 p-4 sm:p-5`}>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label={t.appName} required value={text("presAppName")} onChange={(v) => set("presAppName", v)} maxLength={L.appName} />
          <TextField label={t.studentName} required value={text("presStudentName")} onChange={(v) => set("presStudentName", v)} maxLength={L.studentName} />
        </div>
        <TextField label={t.tagline} value={text("presTagline")} onChange={(v) => set("presTagline", v)} maxLength={L.tagline} placeholder={t.taglinePlaceholder} />
        <ChoiceGroup
          label={t.style}
          options={ABP_PRESENTATION_STYLES.map((s) => ({ value: s, label: t.styles[s].label, description: t.styles[s].hint }))}
          value={text("presStyle")}
          onChange={(v) => set("presStyle", v)}
          columns="sm:grid-cols-2 lg:grid-cols-4"
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-navy-soft">{edited ? t.edited : t.generated}</p>
        <button
          type="button"
          className={btn.ghost}
          onClick={() => {
            if (window.confirm(t.resetConfirm)) set("presContent", buildAbpPresentation(data, locale));
          }}
        >
          {t.reset}
        </button>
      </div>

      <SlideCard n={2} title={t.slide(2, t.slides[1])}>
        <TextArea label={t.problem} value={content.problem.problem} onChange={(v) => update((c) => void (c.problem.problem = v))} maxLength={L.problem} rows={3} />
        <TextArea label={t.audience} value={content.problem.audience} onChange={(v) => update((c) => void (c.problem.audience = v))} maxLength={L.audience} rows={2} />
      </SlideCard>
      <SlideCard n={3} title={t.slide(3, t.slides[2])}>
        <TextArea label={t.solution} value={content.solution.solution} onChange={(v) => update((c) => void (c.solution.solution = v))} maxLength={L.solution} rows={3} />
        <ListField label={t.features} value={content.solution.features} onChange={(v) => update((c) => void (c.solution.features = v.slice(0, L.maxFeatures)))} rows={3} />
      </SlideCard>
      <SlideCard n={4} title={t.slide(4, t.slides[3])}>
        <p className="text-sm text-navy-soft">{t.designsIncluded(approvedDesigns)}</p>
        {content.pages.map((p, i) => (
          <div key={i} className="grid gap-3 md:grid-cols-[1fr_2fr]">
            <TextField label={t.pageName(i + 1)} value={p.name} onChange={(v) => update((c) => void (c.pages[i].name = v))} maxLength={L.pageName} />
            <TextField label={t.pagePurpose} value={p.purpose} onChange={(v) => update((c) => void (c.pages[i].purpose = v))} maxLength={L.pagePurpose} />
          </div>
        ))}
      </SlideCard>
      <SlideCard n={5} title={t.slide(5, t.slides[4])}>
        <TextArea label={t.database} value={content.database.summary} onChange={(v) => update((c) => void (c.database.summary = v))} maxLength={L.dbSummary} rows={2} />
        <ListField label={t.tables} value={content.database.tables} onChange={(v) => update((c) => void (c.database.tables = v.slice(0, L.maxTables)))} rows={3} />
      </SlideCard>
      <SlideCard n={6} title={t.slide(6, t.slides[5])}>
        <p className="text-sm">
          <strong>{t.liveUrl}</strong>{" "}
          {abpText(data, "liveUrl") ? (
            <a href={abpText(data, "liveUrl")} target="_blank" rel="noopener noreferrer" dir="ltr" className="break-all font-semibold text-blue hover:underline">
              {abpText(data, "liveUrl")}
            </a>
          ) : (
            <span className="text-danger">
              <Rich text={t.noUrl} />
            </span>
          )}
        </p>
      </SlideCard>
      <SlideCard n={7} title={t.slide(7, t.slides[6])}>
        <ListField label={t.lessons} value={content.lessons} onChange={(v) => update((c) => void (c.lessons = v.slice(0, L.maxLessons)))} rows={4} />
      </SlideCard>

      <section className="bg-gradient-navy rounded-card p-5 text-white shadow-card sm:p-6">
        <h2 dir="auto" className="text-start text-xl font-bold">
          {content.title.appName}
        </h2>
        <ol className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
          {t.slides.map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="font-display font-bold text-orange">{String(i + 1).padStart(2, "0")}</span> {s}
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary} onClick={generate} disabled={state === "working"}>
            <DownloadIcon className="size-4" />
            {state === "working" ? t.working : data.presentationGeneratedAt ? t.again : t.generate}
          </button>
          <p role="status" aria-live="polite" className="text-sm text-white/90">
            {state === "working" ? t.working : message}
          </p>
        </div>
        {data.presentationGeneratedAt && (
          <p className="mt-3 text-sm text-white/80" suppressHydrationWarning>
            {t.lastGenerated(formatDateTime(data.presentationGeneratedAt, locale))}
          </p>
        )}
      </section>
      {state === "error" && message && (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-danger bg-white p-4 text-sm font-medium text-danger">
          <AlertIcon className="mt-0.5 size-5 shrink-0" /> {message}
        </p>
      )}
      <PromptCard code="ABP-5C" title={t.practiceTitle} description={t.practiceDescription} prompt={abp.A5C(data)} tool="chatgpt" destination={t.practiceDestination} />
    </>
  );
}

// 5.5 -----------------------------------------------------------------------
export function Submit() {
  const { m, locale } = useI18n();
  const { data, extras } = useAbpStep();
  const router = useRouter();
  const t = m.abp.submit;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idea = getIdea(data);
  const pages = getPages(data);
  const approved = pages.filter((p) => ["approved", "review"].includes(designStatus(data, p.id))).length;
  const schema = getSchema(data);
  const url = abpText(data, "liveUrl");
  const generatedAt = data.presentationGeneratedAt;

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await submitProjectAction("abp").catch(() => null);
    setBusy(false);
    if (res?.ok) router.refresh();
    else setError(res && "error" in res ? res.error : t.failed);
  }

  const own = (value: string) => (
    <span dir="auto" className="block text-start">
      {value || "—"}
    </span>
  );
  const rows: [string, React.ReactNode][] = [
    [t.student, own(abpText(data, "presStudentName") || extras.displayName)],
    [t.app, own(idea?.appName ?? "")],
    [t.problem, own(idea?.problem ?? "")],
    [t.solution, own(idea?.solution ?? "")],
    [
      t.features,
      <ol key="f" className="list-decimal space-y-0.5 ps-5">
        {appFeatures(data).map((f, i) => (
          <li key={i} dir="auto" className="text-start">
            {f}
          </li>
        ))}
      </ol>,
    ],
    [t.pages, t.pagesValue(pages.length, approved)],
    [t.database, t.databaseValue(schema?.tables.length ?? 0, schema?.relations.length ?? 0)],
    [t.api, t.apiValue(getApiPlan(data)?.endpoints.length ?? 0)],
    [
      t.url,
      url ? (
        <a key="u" href={url} target="_blank" rel="noopener noreferrer" dir="ltr" className="inline-flex items-center gap-1 break-all font-semibold text-blue hover:underline">
          {url} <ExternalIcon className="size-3.5 shrink-0" />
        </a>
      ) : (
        <span className="text-danger">{t.notSaved}</span>
      ),
    ],
    [t.presentation, generatedAt ? <span suppressHydrationWarning>{t.generated(formatDateTime(generatedAt, locale))}</span> : <span className="text-danger">{t.notGenerated}</span>],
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
            <h2 className="mt-2 text-2xl font-bold">{t.doneTitle}</h2>
            <p className="mt-1 text-white/85" suppressHydrationWarning>
              {t.submittedOn(formatDateTime(extras.submittedAt, locale))}
              {extras.updatedAfterSubmission ? t.updatedNote : t.reopenNote}
            </p>
            <Link href="/courses/abp/blueprint" className={`${btn.primary} mt-3`}>
              {t.blueprint} <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </section>
      )}
      <section className={`${card} p-4 sm:p-5`} aria-labelledby="abp-summary">
        <h2 id="abp-summary" className="mb-3 text-lg font-bold">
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
    </>
  );
}
