"use client";

import Link from "next/link";
import { checklistItems } from "@/lib/course";
import type { Messages } from "@/lib/i18n/messages";
import { extractApis, extractTables, planSection, splitFeature } from "@/lib/parsers";
import { val, type ProjectData } from "@/lib/project-data";
import { getPlan } from "@/lib/project-plan";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea } from "../FormField";
import { useI18n } from "../I18nProvider";
import { ArrowRightIcon, CheckIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { useStep } from "./StepContext";

function featureOptions(data: ProjectData, m: Messages) {
  return (["feature1", "feature2", "feature3"] as const).map((k, i) => {
    const f = splitFeature(val(data, k));
    return { value: String(i + 1), label: m.s2.featureOption(i + 1, f.name || m.s2.notSaved), name: f.name || m.s2.notSaved, description: f.description || undefined };
  });
}

function PlanBlock({ title, text, empty }: { title: string; text: string; empty: string }) {
  return (
    <div className="min-w-0 rounded-control border border-line bg-cream p-3">
      <h3 className="mb-1.5 text-sm font-bold uppercase tracking-wide text-navy-muted">{title}</h3>
      {text ? (
        <pre dir="auto" className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-start font-sans text-sm leading-relaxed">
          {text}
        </pre>
      ) : (
        <p className="text-sm italic text-navy-muted">{empty}</p>
      )}
    </div>
  );
}

/** Data / database / API parts of the saved plan: the structured plan, or the older pasted text. */
function savedPlanBlocks(data: ProjectData) {
  const plan = getPlan(data);
  if (plan)
    return {
      data: plan.dataNeeded.map((d) => `• ${d}`).join("\n"),
      database: plan.databasePlan
        .map((t) => `${t.tableName}${t.purpose ? ` — ${t.purpose}` : ""}${t.importantFields.length ? `\n   ${t.importantFields.join(", ")}` : ""}`)
        .join("\n\n"),
      api: plan.apiPlan.map((a) => `${a.method} ${a.route}${a.purpose ? ` — ${a.purpose}` : ""}`).join("\n"),
    };
  const text = val(data, "projectPlan");
  return {
    data: planSection(text, "data") || val(data, "planData"),
    database: planSection(text, "database") || val(data, "planTables"),
    api: planSection(text, "api") || val(data, "planApis"),
  };
}

// 1 -------------------------------------------------------------------------
export function ReviewPlan() {
  const { m, prompts } = useI18n();
  const { data, text, set } = useStep();
  const t = m.s2.review;
  const blocks = savedPlanBlocks(data);
  return (
    <>
      <InfoCard title={t.savedPlan}>
        <div className="grid gap-3 lg:grid-cols-3">
          <PlanBlock title={t.data} text={blocks.data} empty={t.notFound} />
          <PlanBlock title={t.database} text={blocks.database} empty={t.notFound} />
          <PlanBlock title={t.api} text={blocks.api} empty={t.notFound} />
        </div>
        <Link href="/courses/qiib/session/1/project-plan" className="mt-3 inline-block text-sm font-semibold text-blue hover:underline">
          {t.viewPlan}
        </Link>
      </InfoCard>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="S2-A" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S2A(data)} tool="chatgpt" destination={t.destination} />
      <TextArea label={t.notes} hint={t.notesHint} value={text("backendNotes")} onChange={(v) => set("backendNotes", v)} maxLength={5000} rows={3} />
    </>
  );
}

// 2 -------------------------------------------------------------------------
export function BackendPlan() {
  const { m, prompts } = useI18n();
  const { text, set } = useStep();
  const t = m.s2.backendPlan;
  const plan = text("backendPlan");
  const tables = extractTables(plan);
  const apis = extractApis(plan);
  return (
    <>
      <PromptCard code="S2-B" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S2B()} tool="chatgpt" destination={t.destination} />
      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea label={t.label} hint={t.hint} required value={plan} onChange={(v) => set("backendPlan", v)} maxLength={30000} rows={16} />
        {plan.length > 80 && (
          <p role="status" className="flex flex-wrap gap-x-4 gap-y-1 rounded-control bg-sage-soft px-3 py-2 text-sm">
            <span className="font-bold">{t.found}</span>
            <span>
              <CheckIcon className="me-1 inline size-4" />
              {m.s1.plan.tables(tables.length)}
              {tables.length ? (
                <>
                  {" "}
                  (<bdi>{tables.join(", ")}</bdi>)
                </>
              ) : null}
            </span>
            <span>
              <CheckIcon className="me-1 inline size-4" />
              {m.s1.plan.apis(apis.length)}
            </span>
          </p>
        )}
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function ImplementBackend() {
  const { m, prompts } = useI18n();
  const { data, list, set } = useStep();
  const t = m.s2.implement;
  return (
    <>
      <HowTo title={t.howToTitle} steps={t.howTo} />
      <PromptCard code="S2-C" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S2C(data)} tool="codex" destination={m.prompt.codexRepo} />
      <Checklist
        legend={t.checklist}
        items={checklistItems("backendBuild", m)}
        value={list("backendBuildChecklist")}
        onChange={(v) => set("backendBuildChecklist", v)}
      />
    </>
  );
}

// 4 -------------------------------------------------------------------------
export function FirstFeature() {
  const { m } = useI18n();
  const { data, text, list, set } = useStep();
  const t = m.s2.first;
  return (
    <>
      <InfoCard title={t.flowTitle}>
        <ol className="flex flex-wrap items-center gap-2" aria-label={t.flowLabel}>
          {t.flow.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-control bg-navy px-3 py-1.5 text-sm font-semibold text-white">{f}</span>
              {i < t.flow.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
      </InfoCard>
      <ChoiceGroup
        label={t.choose}
        required
        options={featureOptions(data, m)}
        value={text("firstFeature")}
        onChange={(v) => set("firstFeature", v)}
        columns="md:grid-cols-3"
      />
      <Checklist
        legend={t.checklist}
        description={t.checklistHint}
        items={checklistItems("firstFeature", m)}
        value={list("firstFeatureChecklist")}
        onChange={(v) => set("firstFeatureChecklist", v)}
      />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function RemainingFeatures() {
  const { m, prompts } = useI18n();
  const { data, list, set } = useStep();
  const t = m.s2.remaining;
  const { completed } = prompts.featureSplit(data);
  const names = featureOptions(data, m).map((o) => o.name);
  const items = checklistItems("session2", m).map((item) => {
    const n = item.id.match(/^f(\d)$/);
    return n ? { ...item, label: `${item.label} — ${names[Number(n[1]) - 1]}` } : item;
  });
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <strong>{t.working}</strong> <bdi>{completed}</bdi>
        </p>
      </InfoCard>
      <PromptCard code="S2-D" title={t.promptTitle} description={t.promptDescription} prompt={prompts.S2D(data)} tool="codex" destination={m.prompt.codexRepo} />
      <Checklist legend={t.checklist} items={items} value={list("session2Checklist")} onChange={(v) => set("session2Checklist", v)} />
    </>
  );
}
