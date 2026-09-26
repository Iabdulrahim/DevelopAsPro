"use client";

import Link from "next/link";
import { useState } from "react";
import { BANKING_PROBLEMS, CARD_STYLES, checklistItems, chosenProblemText, DESIGN_STYLES, DESIGN_THEMES } from "@/lib/course";
import { extractApis, extractPages, extractTables, parseIdea, structurePlan } from "@/lib/parsers";
import { val } from "@/lib/project-data";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { useI18n } from "../I18nProvider";
import { CheckIcon, WandIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { ProjectSummaryCard } from "../ProjectSummaryCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn } from "../ui";
import { useStep } from "./StepContext";

// 1.1 -----------------------------------------------------------------------
export function ChooseProblem() {
  const { m } = useI18n();
  const { text, set } = useStep();
  const t = m.s1.choose;
  const choice = text("problemChoice");
  const options = BANKING_PROBLEMS.map((id) => {
    const p = id === "other" ? m.course.otherProblem : m.course.problems[id];
    return { value: id, label: p.title, description: p.description };
  });
  return (
    <>
      <ChoiceGroup
        label={t.label}
        hint={t.hint}
        required
        options={options}
        value={choice}
        onChange={(v) => set("problemChoice", v)}
        columns="sm:grid-cols-2 lg:grid-cols-3"
      />
      {choice === "other" && (
        <TextArea
          label={t.customLabel}
          hint={t.customHint}
          required
          value={text("customProblem")}
          onChange={(v) => set("customProblem", v)}
          maxLength={600}
          rows={3}
          placeholder={t.customPlaceholder}
        />
      )}
      <InfoCard tone="sage">
        <p>
          <Rich text={t.tip} />
        </p>
      </InfoCard>
    </>
  );
}

// 1.2 -----------------------------------------------------------------------
export function DiscussProblem() {
  const { m, prompts } = useI18n();
  const { data } = useStep();
  const t = m.s1.discuss;
  return (
    <>
      <InfoCard title={t.chosen}>
        <p dir="auto" className="break-words text-start">
          {chosenProblemText(data, m) || <em>{t.noneChosen}</em>}
        </p>
        <Link href="/session/1/choose-problem" className="mt-2 inline-block text-sm font-semibold text-blue hover:underline">
          {t.change}
        </Link>
      </InfoCard>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard
        code="S1-A"
        title={t.promptTitle}
        description={t.promptDescription}
        prompt={prompts.S1A(data)}
        tool="chatgpt"
        destination={m.prompt.newChat}
      />
    </>
  );
}

// 1.3 -----------------------------------------------------------------------
const IDEA_FIELDS = [
  { key: "projectName", rows: 0, max: 80, hint: "name" },
  { key: "bankingProblem", rows: 3, max: 2000 },
  { key: "targetUser", rows: 2, max: 1000 },
  { key: "solution", rows: 3, max: 2000 },
  { key: "feature1", rows: 2, max: 800, hint: "feature" },
  { key: "feature2", rows: 2, max: 800, hint: "feature" },
  { key: "feature3", rows: 2, max: 800, hint: "feature" },
  { key: "whyUseful", rows: 3, max: 1500 },
] as const;

export function FinalIdea() {
  const { m, prompts } = useI18n();
  const { text, setMany, set } = useStep();
  const t = m.s1.idea;
  const [paste, setPaste] = useState("");
  const [fillMessage, setFillMessage] = useState<string | null>(null);

  function autoFill() {
    const parsed = parseIdea(paste);
    const count = Object.keys(parsed).length;
    if (!count) {
      setFillMessage(t.notRecognised);
      return;
    }
    setMany(parsed);
    setFillMessage(t.filled(count));
  }

  return (
    <>
      <PromptCard
        code="S1-B"
        title={t.promptTitle}
        description={t.promptDescription}
        prompt={prompts.S1B()}
        tool="chatgpt"
        destination={m.prompt.sameChat}
      />

      <InfoCard title={t.saveTitle}>
        <p className="mb-3 text-navy-soft">
          <Rich text={t.saveIntro} />
        </p>
        <TextArea label={t.pasteLabel} value={paste} onChange={setPaste} rows={5} placeholder={t.pastePlaceholder} />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.secondary} onClick={autoFill} disabled={!paste.trim()}>
            <WandIcon className="size-4" /> {t.fill}
          </button>
          {fillMessage && (
            <p role="status" className="text-sm font-medium">
              {fillMessage}
            </p>
          )}
        </div>
      </InfoCard>

      <section aria-labelledby="idea-heading" className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="idea-heading" className="text-lg font-bold">
          {t.sectionTitle}
        </h2>
        {IDEA_FIELDS.map((f) => {
          const hint = "hint" in f ? (f.hint === "name" ? t.nameHint : t.featureHint) : undefined;
          return f.rows === 0 ? (
            <TextField key={f.key} label={m.fields[f.key]} hint={hint} required value={text(f.key)} onChange={(v) => set(f.key, v)} maxLength={f.max} />
          ) : (
            <TextArea
              key={f.key}
              label={m.fields[f.key]}
              hint={hint}
              required
              value={text(f.key)}
              onChange={(v) => set(f.key, v)}
              maxLength={f.max}
              rows={f.rows}
            />
          );
        })}
      </section>
    </>
  );
}

// 2.1 -----------------------------------------------------------------------
export function DiscussPlan() {
  const { m, prompts } = useI18n();
  const { data } = useStep();
  const t = m.s1.discussPlan;
  return (
    <>
      <ProjectSummaryCard data={data} editHref="/session/1/final-idea" title={m.summary.savedIdea} />
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard
        code="S1-C"
        title={t.promptTitle}
        description={t.promptDescription}
        prompt={prompts.S1C(data)}
        tool="chatgpt"
        destination={t.destination}
      />
    </>
  );
}

// 2.2 -----------------------------------------------------------------------
export function ProjectPlan() {
  const { m, prompts } = useI18n();
  const { text, set, setMany } = useStep();
  const t = m.s1.plan;
  const plan = text("projectPlan");
  const pages = extractPages(plan);
  const tables = extractTables(plan);
  const apis = extractApis(plan);
  const [open, setOpen] = useState(Boolean(text("planPages") || text("planTables")));

  return (
    <>
      <PromptCard code="S1-D" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S1D()} tool="chatgpt" destination={t.destination} />
      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea
          label={t.label}
          hint={t.hint}
          required
          value={plan}
          onChange={(v) => set("projectPlan", v)}
          maxLength={30000}
          rows={16}
          placeholder={t.placeholder}
        />
        {plan.length > 80 && (
          <p role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control bg-sage-soft px-3 py-2 text-sm">
            <span className="font-bold">{t.found}</span>
            <span>
              <CheckIcon className="me-1 inline size-4" />
              <bdi>{t.pages(pages.length, pages.map((p) => p.name).join(", "))}</bdi>
            </span>
            <span>
              <CheckIcon className="me-1 inline size-4" />
              {t.tables(tables.length)}
            </span>
            <span>
              <CheckIcon className="me-1 inline size-4" />
              {t.apis(apis.length)}
            </span>
          </p>
        )}
        {plan.length > 80 && pages.length > 4 && <p className="text-sm font-semibold text-danger">{t.tooManyPages}</p>}
      </section>

      <details
        open={open}
        onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
        className="rounded-card border border-line bg-white p-4 shadow-card sm:p-5"
      >
        <summary className="cursor-pointer text-lg font-bold">{t.optionalTitle}</summary>
        <p className="mt-2 text-sm text-navy-soft">
          <Rich text={t.optionalIntro} />
        </p>
        <button type="button" className={`${btn.secondary} mt-3`} disabled={plan.length < 80} onClick={() => setMany(structurePlan(plan))}>
          <WandIcon className="size-4" /> {t.autoFill}
        </button>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <TextArea label={t.pagesLabel} value={text("planPages")} onChange={(v) => set("planPages", v)} rows={4} maxLength={5000} />
          <TextArea label={t.dataLabel} value={text("planData")} onChange={(v) => set("planData", v)} rows={4} maxLength={5000} />
          <TextArea label={t.tablesLabel} value={text("planTables")} onChange={(v) => set("planTables", v)} rows={4} maxLength={5000} />
          <TextArea label={t.apisLabel} value={text("planApis")} onChange={(v) => set("planApis", v)} rows={4} maxLength={5000} />
        </div>
      </details>
    </>
  );
}

// 2.3 -----------------------------------------------------------------------
export function Design() {
  const { m, prompts } = useI18n();
  const { text, set, data } = useStep();
  const t = m.s1.design;
  const [showFinal, setShowFinal] = useState(Boolean(val(data, "uiSpec")));
  const opts = (values: readonly string[], labels: Record<string, string>) => values.map((v) => ({ value: v, label: labels[v] ?? v }));

  return (
    <>
      <section aria-labelledby="prefs" className="space-y-5 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="prefs" className="text-lg font-bold">
          {t.partA}
        </h2>
        <ChoiceGroup
          label={m.fields.designStyle}
          required
          options={opts(DESIGN_STYLES, m.course.designStyles)}
          value={text("designStyle")}
          onChange={(v) => set("designStyle", v)}
          columns="grid-cols-2 sm:grid-cols-3"
        />
        {text("designStyle") === "Custom" && (
          <TextField
            label={t.customLabel}
            value={text("designStyleCustom")}
            onChange={(v) => set("designStyleCustom", v)}
            maxLength={300}
            placeholder={t.customPlaceholder}
          />
        )}
        <ChoiceGroup
          label={m.fields.designTheme}
          required
          options={opts(DESIGN_THEMES, m.course.themes)}
          value={text("designTheme")}
          onChange={(v) => set("designTheme", v)}
          columns="grid-cols-2 sm:grid-cols-3"
        />
        <TextField label={t.colors} value={text("designColors")} onChange={(v) => set("designColors", v)} maxLength={200} placeholder={t.colorsPlaceholder} />
        <ChoiceGroup
          label={m.fields.designCardStyle}
          required
          options={opts(CARD_STYLES, m.course.cardStyles)}
          value={text("designCardStyle")}
          onChange={(v) => set("designCardStyle", v)}
          columns="grid-cols-2 lg:grid-cols-4"
        />
        <TextArea
          label={t.priority}
          hint={t.priorityHint}
          value={text("designDashboardPriority")}
          onChange={(v) => set("designDashboardPriority", v)}
          maxLength={600}
          rows={2}
        />
        <TextArea label={t.special} value={text("designSpecialRequest")} onChange={(v) => set("designSpecialRequest", v)} maxLength={600} rows={2} />
      </section>

      <PromptCard
        code="S1-E"
        title={t.promptETitle}
        description={t.promptEDescription}
        prompt={prompts.S1E(data)}
        tool="chatgpt"
        destination={t.promptEDestination}
      />

      <section aria-labelledby="final-ui" className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="final-ui" className="text-lg font-bold">
          {t.partB}
        </h2>
        {!showFinal ? (
          <div>
            <p className="mb-3 text-navy-soft">{t.whenDone}</p>
            <button type="button" className={btn.secondary} onClick={() => setShowFinal(true)}>
              <WandIcon className="size-4" /> {t.structure}
            </button>
          </div>
        ) : (
          <>
            <PromptCard
              code="S1-F"
              title={t.promptFTitle}
              description={t.promptFDescription}
              prompt={prompts.S1F()}
              tool="chatgpt"
              destination={t.promptFDestination}
            />
            <TextArea label={t.specLabel} hint={t.specHint} required value={text("uiSpec")} onChange={(v) => set("uiSpec", v)} maxLength={30000} rows={14} />
          </>
        )}
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function BuildFrontend() {
  const { m, prompts } = useI18n();
  const { data, list, set } = useStep();
  const t = m.s1.frontend;
  const includes: [string, boolean][] = [
    [t.idea, Boolean(val(data, "projectName") && val(data, "feature1"))],
    [t.plan, val(data, "projectPlan").length > 80],
    [t.spec, val(data, "uiSpec").length > 80],
  ];
  return (
    <>
      <InfoCard title={t.includes}>
        <ul className="flex flex-wrap gap-2">
          {includes.map(([label, ok]) => (
            <li
              key={label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${
                ok ? "border-green bg-green-soft" : "border-danger text-danger"
              }`}
            >
              {ok ? <CheckIcon className="size-4" /> : "✕"} {label}
              {!ok && ` ${t.missing}`}
            </li>
          ))}
        </ul>
      </InfoCard>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="S1-G" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S1G(data)} tool="codex" destination={m.prompt.codexRepo} />
      <Checklist
        legend={t.checklist}
        description={t.checklistHint}
        items={checklistItems("frontend", m)}
        value={list("frontendChecklist")}
        onChange={(v) => set("frontendChecklist", v)}
      />
    </>
  );
}
