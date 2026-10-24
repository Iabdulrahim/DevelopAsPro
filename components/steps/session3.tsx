"use client";

import Link from "next/link";
import { checklistItems, CHECKLISTS } from "@/lib/course";
import { val } from "@/lib/project-data";
import { isValidProjectUrl, normaliseProjectUrl } from "@/lib/validation";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { useI18n } from "../I18nProvider";
import { ArrowRightIcon, CheckIcon, ExternalIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn } from "../ui";
import { useStep } from "./StepContext";

// 1 -------------------------------------------------------------------------
export function SelfTest() {
  const { m } = useI18n();
  const { list, set, text } = useStep();
  const t = m.s3.self;
  const passed = list("selfTest").length;
  const total = CHECKLISTS.selfTest.length;
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <Checklist legend={t.checklist} items={checklistItems("selfTest", m)} value={list("selfTest")} onChange={(v) => set("selfTest", v)} />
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

// 2 -------------------------------------------------------------------------
export function PeerTest() {
  const { m } = useI18n();
  const { text, set } = useStep();
  const t = m.s3.peer;
  return (
    <>
      <HowTo title={t.howToTitle} steps={t.howTo} />
      <section className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea label={t.bug} required value={text("peerBug")} onChange={(v) => set("peerBug", v)} maxLength={300} rows={2} placeholder={t.bugPlaceholder} />
        <TextArea
          label={t.confusing}
          required
          value={text("peerConfusing")}
          onChange={(v) => set("peerConfusing", v)}
          maxLength={300}
          rows={2}
          placeholder={t.confusingPlaceholder}
        />
        <TextArea
          label={t.improvement}
          required
          value={text("peerImprovement")}
          onChange={(v) => set("peerImprovement", v)}
          maxLength={300}
          rows={2}
          placeholder={t.improvementPlaceholder}
        />
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function Fix() {
  const { m, prompts } = useI18n();
  const { data, list, set } = useStep();
  const t = m.s3.fix;
  const feedback: [string, string][] = [
    [m.fields.peerBug, val(data, "peerBug")],
    [m.fields.peerConfusing, val(data, "peerConfusing")],
    [m.fields.peerImprovement, val(data, "peerImprovement")],
  ];
  return (
    <>
      <InfoCard title={t.feedback}>
        <dl className="grid gap-3 md:grid-cols-3">
          {feedback.map(([label, value], i) => (
            <div key={label} className="min-w-0 rounded-control bg-sage-soft p-3">
              <dt className="text-xs font-bold uppercase tracking-wide text-navy-muted">{t.priority(i + 1, label)}</dt>
              <dd dir="auto" className="mt-1 break-words text-start text-sm">
                {value || <em>{m.common.notSavedYet}</em>}
              </dd>
            </div>
          ))}
        </dl>
        <Link href="/courses/qiib/session/3/peer-test" className="mt-3 inline-block text-sm font-semibold text-blue hover:underline">
          {t.edit}
        </Link>
      </InfoCard>
      <PromptCard code="S3-A" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S3A(data)} tool="codex" destination={m.prompt.codexRepo} />
      <Checklist legend={t.checklist} items={checklistItems("fix", m)} value={list("fixChecklist")} onChange={(v) => set("fixChecklist", v)} />
    </>
  );
}

// 4 -------------------------------------------------------------------------
export function FinalImprovement() {
  const { m, prompts } = useI18n();
  const { data, text, set } = useStep();
  const t = m.s3.improve;
  const status = text("finalImprovementStatus");
  const hasIdea = Boolean(text("finalImprovement").trim());
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <TextArea
        label={t.label}
        hint={t.hint}
        value={text("finalImprovement")}
        onChange={(v) => {
          set("finalImprovement", v);
          if (status === "skipped" && v.trim()) set("finalImprovementStatus", "planned");
        }}
        maxLength={800}
        rows={3}
        placeholder={t.placeholder}
      />
      {hasIdea && status !== "skipped" && (
        <PromptCard code="S3-B" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S3B(data)} tool="codex" destination={m.prompt.codexRepo} />
      )}
      <ChoiceGroup
        label={t.status}
        options={[
          { value: "planned", label: t.planned, description: t.plannedHint },
          { value: "done", label: t.done, description: t.doneHint },
          { value: "skipped", label: t.skipped, description: t.skippedHint },
        ]}
        value={status}
        onChange={(v) => set("finalImprovementStatus", v)}
      />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function Launch() {
  const { m } = useI18n();
  const { text, list, set } = useStep();
  const t = m.s3.launch;
  const raw = text("vercelUrl");
  const url = normaliseProjectUrl(raw);
  const valid = isValidProjectUrl(url);
  return (
    <>
      <InfoCard title={t.title}>
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label={t.pathLabel}>
          {t.path.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="rounded-control bg-navy px-3 py-1.5 text-white">{s}</span>
              {i < t.path.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
        <ul className="mt-3 list-disc space-y-1 ps-5 text-sm">
          {t.steps.map((s) => (
            <li key={s}>
              <Rich text={s} />
            </li>
          ))}
        </ul>
      </InfoCard>
      <Checklist legend={t.deployChecklist} items={checklistItems("deploy", m)} value={list("deployChecklist")} onChange={(v) => set("deployChecklist", v)} />

      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextField
          label={t.urlLabel}
          hint={t.urlHint}
          required
          type="url"
          inputMode="url"
          value={raw}
          onChange={(v) => set("vercelUrl", v)}
          maxLength={300}
          placeholder="https://your-project.vercel.app"
          error={raw.trim() && !valid ? t.urlInvalid : undefined}
        />
        {valid && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <CheckIcon className="size-4" /> {t.valid}
            </p>
            <a href={url} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
              {t.open} <ExternalIcon className="size-4" />
            </a>
          </div>
        )}
      </section>

      <Checklist legend={t.launchChecklist} items={checklistItems("launch", m)} value={list("launchChecklist")} onChange={(v) => set("launchChecklist", v)} />
    </>
  );
}
