"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  describePlanIssue,
  emptyApi,
  emptyPage,
  emptyPlan,
  emptyTable,
  HTTP_METHODS,
  importProjectPlan,
  PLAN_LIMITS,
  textToList,
  type PlanImportResult,
  type ProjectPlan,
} from "@/lib/project-plan";
import { TextArea, TextField } from "../FormField";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, PlusIcon, TrashIcon, WandIcon } from "../icons";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn, input } from "../ui";
import { useStep } from "./StepContext";

const FORM_ID = "plan-form";

/**
 * Step 2.2 — Final Project Plan.
 * Copy S1-D → ChatGPT answers with ONE JSON object → paste it once → Auto-Fill fills the whole
 * editable plan (`structuredPlan`). Import is atomic: the plan changes only if the answer parsed
 * AND validated. Older students may still have the pasted-text plan (`projectPlan`).
 */
export function ProjectPlan() {
  const { m, prompts } = useI18n();
  const { values, text, set } = useStep();
  const t = m.s1.plan;
  const raw = values.structuredPlan;
  const plan = raw && typeof raw === "object" ? (raw as ProjectPlan) : null;
  const legacy = text("projectPlan");
  // Remounts the form after an import so every field shows the imported values.
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    if (!formKey) return;
    const el = document.getElementById(FORM_ID);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.focus({ preventScroll: true });
  }, [formKey]);

  function onImport(next: ProjectPlan) {
    set("structuredPlan", next);
    setFormKey((k) => k + 1);
  }

  return (
    <>
      <PromptCard code="S1-D" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S1D()} tool="chatgpt" destination={t.destination} />
      <PlanImport hasPlan={Boolean(plan)} onImport={onImport} />

      <section
        id={FORM_ID}
        tabIndex={-1}
        aria-labelledby="plan-form-title"
        className="scroll-mt-4 space-y-5 rounded-card border border-line bg-white p-4 shadow-card focus:outline-none sm:p-5"
      >
        <div>
          <h2 id="plan-form-title" className="text-lg font-bold">
            {t.formTitle}
          </h2>
          <p className="mt-1 text-sm text-navy-soft">{plan ? t.formIntro : <Rich text={t.emptyIntro} />}</p>
        </div>
        {plan ? (
          <PlanForm key={formKey} plan={plan} onChange={(next) => set("structuredPlan", next)} />
        ) : (
          <button type="button" className={btn.ghost} onClick={() => set("structuredPlan", emptyPlan())}>
            {t.fillManually}
          </button>
        )}
      </section>

      {!plan && legacy && (
        <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
          <h2 className="text-lg font-bold">{t.legacyTitle}</h2>
          <p className="text-sm text-navy-soft">
            <Rich text={t.legacyIntro} />
          </p>
          <TextArea label={t.legacyLabel} value={legacy} onChange={(v) => set("projectPlan", v)} maxLength={30000} rows={10} />
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Paste box + Auto-Fill

function PlanImport({ hasPlan, onImport }: { hasPlan: boolean; onImport: (plan: ProjectPlan) => void }) {
  const { m } = useI18n();
  const t = m.s1.plan;
  const id = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [paste, setPaste] = useState("");
  const [result, setResult] = useState<PlanImportResult | null>(null);
  const [pending, setPending] = useState<ProjectPlan | null>(null);

  function autoFill() {
    // PARSE → VALIDATE → NORMALISE first; nothing in the form changes unless all of it succeeded.
    const res = importProjectPlan(paste);
    setPending(null);
    if (!res.ok) {
      console.warn("[plan import] failed", { stage: res.stage, legacyMarkdown: res.legacyMarkdown, issues: res.issues, length: paste.length });
      setResult(res);
      return;
    }
    if (hasPlan) {
      setResult(null);
      setPending(res.plan); // ask before replacing a plan the student may have edited
      return;
    }
    apply(res.plan);
  }

  function apply(plan: ProjectPlan) {
    onImport(plan);
    setPending(null);
    setResult({ ok: true, plan });
    setPaste("");
  }

  function tryAgain() {
    areaRef.current?.focus();
    areaRef.current?.select(); // the next paste replaces the old text
  }

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
      <h2 id={`${id}-title`} className="text-lg font-bold">
        {t.importTitle}
      </h2>
      <p className="text-navy-soft">
        <Rich text={t.importIntro} />
      </p>
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
          {t.pasteLabel}
        </label>
        <textarea
          id={id}
          ref={areaRef}
          className={`${input} min-h-40 resize-y font-mono text-[0.85rem] leading-relaxed`}
          dir="ltr"
          rows={8}
          value={paste}
          placeholder={t.pastePlaceholder}
          spellCheck={false}
          onChange={(e) => {
            setPaste(e.target.value);
            setPending(null);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn.primary} onClick={autoFill} disabled={!paste.trim()}>
          <WandIcon className="size-4" /> {t.autoFill}
        </button>
        <button
          type="button"
          className={btn.ghost}
          onClick={() => {
            setPaste("");
            setResult(null);
            setPending(null);
          }}
          disabled={!paste}
        >
          {t.clear}
        </button>
      </div>

      {pending && (
        <div role="alertdialog" aria-labelledby={`${id}-replace`} className="rounded-control border-2 border-orange bg-orange-soft p-3">
          <p id={`${id}-replace`} className="flex items-start gap-2 font-semibold">
            <AlertIcon className="mt-0.5 size-5 shrink-0 text-navy" />
            {t.replaceWarning}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btn.primary} onClick={() => apply(pending)}>
              {t.replaceConfirm}
            </button>
            <button type="button" className={btn.ghost} onClick={() => setPending(null)}>
              {t.cancel}
            </button>
          </div>
        </div>
      )}

      {result?.ok && (
        <div role="status" className="flex items-start gap-2 rounded-control border border-green bg-green-soft p-3">
          <CheckCircleIcon className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-bold">{t.imported}</p>
            <p className="text-sm">
              <bdi>
                {t.pages(result.plan.pages.length, "")} · {t.tables(result.plan.databasePlan.length)} · {t.apis(result.plan.apiPlan.length)}
              </bdi>
              . {t.importedCheck}
            </p>
          </div>
        </div>
      )}

      {result && !result.ok && <ImportError result={result} onTryAgain={tryAgain} />}
    </section>
  );
}

function ImportError({ result, onTryAgain }: { result: Extract<PlanImportResult, { ok: false }>; onTryAgain: () => void }) {
  const { m } = useI18n();
  const t = m.s1.plan;
  const reason =
    result.stage === "empty"
      ? t.errorEmpty
      : result.legacyMarkdown
        ? t.errorLegacy
        : result.stage === "parse"
          ? t.errorBroken
          : result.stage === "extract"
            ? t.errorNotFound
            : t.errorInvalid;
  const shown = result.issues.slice(0, 6);
  return (
    <div role="alert" className="rounded-control border-2 border-danger bg-white p-3 text-sm">
      <p className="flex items-start gap-2 font-bold text-danger">
        <AlertIcon className="mt-0.5 size-5 shrink-0" />
        {t.errorTitle}
      </p>
      <p className="mt-1">{reason}</p>
      {shown.length > 0 && (
        <>
          <ul className="mt-1 list-disc space-y-0.5 ps-6">
            {shown.map((issue, i) => (
              <li key={i}>{describePlanIssue(issue, m)}</li>
            ))}
          </ul>
          <p className="mt-2">{t.errorAskAgain}</p>
        </>
      )}
      <p className="mt-2 font-semibold">{t.unchanged}</p>
      <button type="button" className={`${btn.ghost} mt-2`} onClick={onTryAgain}>
        {t.tryAgain}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The editable plan

/** A list edited as a textarea, one item per line. Keeps the typed text while editing. */
function ListField({ label, value, onChange, rows = 3 }: { label: string; value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  const joined = value.join("\n");
  const [draft, setDraft] = useState(joined);
  const [synced, setSynced] = useState(joined);
  if (joined !== synced) {
    // Changed from outside (a row above was removed) — show the new value.
    setSynced(joined);
    setDraft(joined);
  }
  return (
    <TextArea
      label={label}
      value={draft}
      rows={rows}
      maxLength={6000}
      onChange={(v) => {
        const next = textToList(v);
        setDraft(v);
        setSynced(next.join("\n"));
        onChange(next);
      }}
    />
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <legend className="float-start mb-1 w-full text-base font-bold text-navy">{title}</legend>
      {hint && <p className="clear-both text-sm text-navy-soft">{hint}</p>}
      <div className="clear-both space-y-3">{children}</div>
    </fieldset>
  );
}

function Item({ title, onRemove, removeLabel, children }: { title: string; onRemove?: () => void; removeLabel?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-control border border-line bg-cream p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        {onRemove && (
          <button type="button" className={`${btn.ghost} min-h-9 px-3 py-1.5`} onClick={onRemove}>
            <TrashIcon className="size-4" /> {removeLabel}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={btn.ghost} onClick={onClick}>
      <PlusIcon className="size-4" /> {label}
    </button>
  );
}

const replaceAt = <T,>(items: T[], index: number, value: T) => items.map((x, i) => (i === index ? value : x));
const removeAt = <T,>(items: T[], index: number) => items.filter((_, i) => i !== index);

function PlanForm({ plan, onChange }: { plan: ProjectPlan; onChange: (plan: ProjectPlan) => void }) {
  const { m } = useI18n();
  const t = m.s1.plan;
  const s = t.sections;
  const patch = (p: Partial<ProjectPlan>) => onChange({ ...plan, ...p });
  const features = [0, 1, 2].map((i) => plan.mainFeatures[i] ?? "");

  return (
    <div className="space-y-5">
      <Group title={s.project}>
        <TextField label={t.projectName} required value={plan.project.name} onChange={(name) => patch({ project: { ...plan.project, name } })} maxLength={PLAN_LIMITS.name} />
        <TextArea label={t.projectPurpose} required value={plan.project.purpose} onChange={(purpose) => patch({ project: { ...plan.project, purpose } })} rows={2} maxLength={PLAN_LIMITS.text} />
        <TextArea label={t.targetUser} required value={plan.project.targetUser} onChange={(targetUser) => patch({ project: { ...plan.project, targetUser } })} rows={2} maxLength={PLAN_LIMITS.text} />
      </Group>

      <Group title={s.mainFeatures}>
        {features.map((f, i) => (
          <TextField key={i} label={t.feature(i + 1)} required value={f} onChange={(v) => patch({ mainFeatures: replaceAt(features, i, v) })} maxLength={PLAN_LIMITS.item} />
        ))}
      </Group>

      <Group title={s.pages} hint={t.pagesHint}>
        {plan.pages.map((p, i) => {
          const setPage = (next: Partial<typeof p>) => patch({ pages: replaceAt(plan.pages, i, { ...p, ...next }) });
          const removable = i >= PLAN_LIMITS.minPages;
          return (
            <Item key={i} title={t.page(i + 1)} onRemove={removable ? () => patch({ pages: removeAt(plan.pages, i) }) : undefined} removeLabel={t.removePage}>
              <div className="grid gap-3 md:grid-cols-2">
                <TextField label={t.pageName} required value={p.name} onChange={(name) => setPage({ name })} maxLength={PLAN_LIMITS.name} />
                <TextArea label={t.purpose} required value={p.purpose} onChange={(purpose) => setPage({ purpose })} rows={2} maxLength={PLAN_LIMITS.text} />
                <ListField label={t.pageFeatures} value={p.features} onChange={(features) => setPage({ features })} />
                <ListField label={t.pageInformation} value={p.importantInformation} onChange={(importantInformation) => setPage({ importantInformation })} />
              </div>
            </Item>
          );
        })}
        {plan.pages.length < PLAN_LIMITS.maxPages && <AddButton label={t.addPage} onClick={() => patch({ pages: [...plan.pages, emptyPage()] })} />}
      </Group>

      <Group title={s.dataNeeded}>
        <ListField label={t.dataNeeded} value={plan.dataNeeded} onChange={(dataNeeded) => patch({ dataNeeded })} rows={4} />
      </Group>

      <Group title={s.databasePlan}>
        {plan.databasePlan.map((table, i) => {
          const setTable = (next: Partial<typeof table>) => patch({ databasePlan: replaceAt(plan.databasePlan, i, { ...table, ...next }) });
          return (
            <Item key={i} title={t.table(i + 1)} onRemove={() => patch({ databasePlan: removeAt(plan.databasePlan, i) })} removeLabel={t.removeTable(i + 1)}>
              <div className="grid gap-3 md:grid-cols-2">
                <TextField label={t.tableName} required ltr value={table.tableName} onChange={(tableName) => setTable({ tableName })} maxLength={PLAN_LIMITS.name} />
                <TextArea label={t.purpose} value={table.purpose} onChange={(purpose) => setTable({ purpose })} rows={2} maxLength={PLAN_LIMITS.text} />
              </div>
              <ListField label={t.tableFields} value={table.importantFields} onChange={(importantFields) => setTable({ importantFields })} rows={4} />
            </Item>
          );
        })}
        {plan.databasePlan.length < PLAN_LIMITS.maxTables && <AddButton label={t.addTable} onClick={() => patch({ databasePlan: [...plan.databasePlan, emptyTable()] })} />}
      </Group>

      <Group title={s.apiPlan}>
        {plan.apiPlan.map((api, i) => {
          const setApi = (next: Partial<typeof api>) => patch({ apiPlan: replaceAt(plan.apiPlan, i, { ...api, ...next }) });
          return (
            <Item key={i} title={t.api(i + 1)} onRemove={() => patch({ apiPlan: removeAt(plan.apiPlan, i) })} removeLabel={t.removeApi(i + 1)}>
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <MethodSelect value={api.method} onChange={(method) => setApi({ method })} />
                <TextField label={t.route} required ltr value={api.route} onChange={(route) => setApi({ route })} maxLength={PLAN_LIMITS.name} placeholder="/api/…" />
              </div>
              <TextArea label={t.purpose} value={api.purpose} onChange={(purpose) => setApi({ purpose })} rows={2} maxLength={PLAN_LIMITS.text} />
              <div className="grid gap-3 md:grid-cols-2">
                <TextArea label={t.input} value={api.input} onChange={(v) => setApi({ input: v })} rows={2} maxLength={PLAN_LIMITS.text} />
                <TextArea label={t.output} value={api.output} onChange={(output) => setApi({ output })} rows={2} maxLength={PLAN_LIMITS.text} />
              </div>
            </Item>
          );
        })}
        {plan.apiPlan.length < PLAN_LIMITS.maxApis && <AddButton label={t.addApi} onClick={() => patch({ apiPlan: [...plan.apiPlan, emptyApi()] })} />}
      </Group>

      <Group title={s.developmentPlan}>
        <ListField label={t.developmentPlan} value={plan.developmentPlan} onChange={(developmentPlan) => patch({ developmentPlan })} rows={5} />
      </Group>

      <Group title={s.scopeRules}>
        <ListField label={t.mustComplete} value={plan.scopeRules.mustComplete} onChange={(mustComplete) => patch({ scopeRules: { ...plan.scopeRules, mustComplete } })} />
        <ListField label={t.optional} value={plan.scopeRules.optional} onChange={(optional) => patch({ scopeRules: { ...plan.scopeRules, optional } })} />
        <ListField
          label={t.doNotAdd}
          value={plan.scopeRules.doNotAddUnlessExtraTime}
          onChange={(doNotAddUnlessExtraTime) => patch({ scopeRules: { ...plan.scopeRules, doNotAddUnlessExtraTime } })}
        />
      </Group>
    </div>
  );
}

function MethodSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { m } = useI18n();
  const id = useId();
  const options: readonly string[] = HTTP_METHODS.includes(value as (typeof HTTP_METHODS)[number]) ? HTTP_METHODS : [value, ...HTTP_METHODS];
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
        {m.s1.plan.method}
      </label>
      <select id={id} dir="ltr" className={`${input} font-mono`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o || "—"}
          </option>
        ))}
      </select>
    </div>
  );
}
