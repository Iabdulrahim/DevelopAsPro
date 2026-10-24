"use client";

import { API_LIMITS, API_METHODS, apiPlanIssues, crudSuggestions, describeApiIssue, newEndpoint, type AbpApiPlan, type AbpEndpoint, type ApiMethod } from "@/lib/abp/api-plan";
import { abpChecklistItems } from "@/lib/abp/course";
import { abpText, appFeatures, FEATURE_STATES, getApiPlan, getSchema, type FeatureStatus } from "@/lib/abp/data";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { AddButton, Item, replaceAt, removeAt } from "../FormBlocks";
import { useI18n } from "../I18nProvider";
import { AlertIcon, ArrowRightIcon, CheckCircleIcon, PlusIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn, card, input } from "../ui";
import { useAbpStep } from "../steps/StepContext";

function FlowChips({ steps, label }: { steps: string[]; label: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label={label}>
      {steps.map((s, i) => (
        <li key={`${s}-${i}`} className="flex items-center gap-2">
          <span className={`rounded-control px-3 py-1.5 text-sm font-semibold ${i === 2 ? "bg-orange text-navy" : "bg-navy text-white"}`}>{s}</span>
          {i < steps.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
        </li>
      ))}
    </ol>
  );
}

// 4.1 -----------------------------------------------------------------------
export function DataFlow() {
  const { m } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.flowStep;
  const features = appFeatures(data);
  const core = Number(abpText(data, "coreFeature"));
  const feature = features[core - 1] ?? features[0] ?? t.yourFeature;
  const schema = getSchema(data);
  const table = schema?.tables[0]?.name || t.yourTable;
  const endpoint = getApiPlan(data)?.endpoints.find((e) => e.method === "POST") ?? null;
  return (
    <>
      <InfoCard title={t.intro}>
        <div dir="ltr" className="ltr">
          <FlowChips steps={t.steps} label={t.intro} />
        </div>
        <ul className="mt-4 space-y-1.5 text-sm">
          {t.explain.map((line) => (
            <li key={line}>
              <Rich text={line} />
            </li>
          ))}
        </ul>
      </InfoCard>
      <InfoCard tone="orange" title={t.exampleTitle}>
        <p>
          <bdi>
            <Rich text={t.example(feature, endpoint?.method ?? "POST", endpoint?.route ?? `/api/${table}`, table)} />
          </bdi>
        </p>
      </InfoCard>
      <section className={`${card} p-4 sm:p-5`} aria-labelledby="methods">
        <h2 id="methods" className="mb-2 text-lg font-bold">
          {t.methodsTitle}
        </h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          {Object.entries(t.methods).map(([method, text]) => (
            <div key={method} className="flex items-baseline gap-3 rounded-control bg-sage-soft px-3 py-2">
              <dt>
                <code className="font-bold">{method}</code>
              </dt>
              <dd className="text-sm">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

// 4.2 -----------------------------------------------------------------------
export function ApiPlanner() {
  const { m } = useI18n();
  const { data, values, set } = useAbpStep();
  const t = m.abp.api;
  const plan = values.apiPlan && typeof values.apiPlan === "object" ? (values.apiPlan as AbpApiPlan) : { endpoints: [] };
  const endpoints = plan.endpoints ?? [];
  const schema = getSchema(data);
  const features = appFeatures(data);
  const setEndpoints = (next: AbpEndpoint[]) => set("apiPlan", { endpoints: next.slice(0, API_LIMITS.max) });
  const issues = apiPlanIssues({ endpoints }, schema);

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
        <p className="mt-2 text-sm font-semibold" dir="ltr">
          <code>{t.methodHelp}</code>
        </p>
      </InfoCard>
      <section className={`${card} space-y-3 p-4 sm:p-5`} aria-labelledby="suggest">
        <h2 id="suggest" className="text-base font-bold">
          {t.suggest}
        </h2>
        {schema?.tables.length ? (
          <div className="flex flex-wrap gap-2">
            {schema.tables.map((tb) => (
              <button
                key={tb.id}
                type="button"
                className={btn.ghost}
                disabled={!tb.name || endpoints.length >= API_LIMITS.max}
                onClick={() => setEndpoints([...endpoints, ...crudSuggestions(tb, t.crud)])}
              >
                <PlusIcon className="size-4" /> <span dir="ltr">{tb.name || "?"}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-navy-soft">{t.noTables}</p>
        )}
      </section>
      <section className={`${card} space-y-3 p-4 sm:p-5`}>
        {endpoints.map((e, i) => {
          const setE = (patch: Partial<AbpEndpoint>) => setEndpoints(replaceAt(endpoints, i, { ...e, ...patch }));
          return (
            <Item key={e.id} title={<span dir="ltr" className="ltr font-mono">{`${t.endpointN(i + 1)} · ${e.method} ${e.route}`}</span>} onRemove={() => setEndpoints(removeAt(endpoints, i))} removeLabel={t.remove}>
              <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
                <div>
                  <label htmlFor={`${e.id}-m`} className="mb-1.5 block text-sm font-bold">
                    {t.method}
                  </label>
                  <select id={`${e.id}-m`} dir="ltr" className={`${input} font-mono`} value={e.method} onChange={(ev) => setE({ method: ev.target.value as ApiMethod })}>
                    {API_METHODS.map((mt) => (
                      <option key={mt}>{mt}</option>
                    ))}
                  </select>
                </div>
                <TextField label={t.route} hint={t.routeHint} required ltr value={e.route} onChange={(route) => setE({ route })} maxLength={API_LIMITS.route} placeholder="/api/…" />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label htmlFor={`${e.id}-f`} className="mb-1.5 block text-sm font-bold">
                    {t.feature}
                  </label>
                  <select id={`${e.id}-f`} dir="auto" className={input} value={features.includes(e.feature) ? e.feature : ""} onChange={(ev) => setE({ feature: ev.target.value })}>
                    <option value="">{t.featureNone}</option>
                    {features.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${e.id}-t`} className="mb-1.5 block text-sm font-bold">
                    {t.table}
                  </label>
                  <select id={`${e.id}-t`} dir="ltr" className={`${input} font-mono`} value={e.tableId} onChange={(ev) => setE({ tableId: ev.target.value })}>
                    <option value="">{t.noTable}</option>
                    {schema?.tables.map((tb) => (
                      <option key={tb.id} value={tb.id}>
                        {tb.name || "?"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <TextField label={t.purpose} required value={e.purpose} onChange={(purpose) => setE({ purpose })} maxLength={API_LIMITS.text} />
              <div className="grid gap-3 md:grid-cols-2">
                <TextArea label={t.inputs} value={e.inputs} onChange={(inputs) => setE({ inputs })} maxLength={API_LIMITS.text} rows={2} />
                <TextArea label={t.outputs} value={e.outputs} onChange={(outputs) => setE({ outputs })} maxLength={API_LIMITS.text} rows={2} />
              </div>
            </Item>
          );
        })}
        <AddButton label={t.add} onClick={() => setEndpoints([...endpoints, newEndpoint()])} disabled={endpoints.length >= API_LIMITS.max} />
        {endpoints.length > API_LIMITS.soft && (
          <p role="status" className="flex items-start gap-2 rounded-control border-2 border-orange bg-orange-soft p-3 text-sm">
            <AlertIcon className="mt-0.5 size-4 shrink-0" /> {t.soft(endpoints.length)}
          </p>
        )}
        {issues.length ? (
          <div role="status" className="rounded-control border-2 border-orange bg-orange-soft p-3 text-sm">
            <p className="flex items-center gap-2 font-bold">
              <AlertIcon className="size-4 shrink-0" /> {t.issuesTitle}
            </p>
            <ul className="mt-1 list-disc space-y-0.5 ps-6">
              {issues.slice(0, 8).map((issue, i) => (
                <li key={i}>{describeApiIssue(issue, m)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p role="status" className="flex items-center gap-2 rounded-control border border-green bg-green-soft p-3 text-sm font-semibold">
            <CheckCircleIcon className="size-4 shrink-0" /> {t.allGood}
          </p>
        )}
      </section>
    </>
  );
}

// 4.3 -----------------------------------------------------------------------
export function BackendPrompts() {
  const { m, abp } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.backendPrompts;
  return (
    <>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="ABP-4A" title={t.apiTitle} description={t.apiDescription} prompt={abp.A4A(data)} tool="codex" destination={m.abp.destinations.codex} />
      <PromptCard code="ABP-4B" title={t.connectTitle} description={t.connectDescription} prompt={abp.A4B(data)} tool="codex" destination={m.abp.destinations.codex} />
    </>
  );
}

// 4.4 -----------------------------------------------------------------------
export function CoreFeature() {
  const { m, abp } = useI18n();
  const { data, text, list, set } = useAbpStep();
  const t = m.abp.core;
  const features = appFeatures(data);
  const chosen = text("coreFeature");
  return (
    <>
      {features.length ? (
        <ChoiceGroup
          label={t.choose}
          hint={t.chooseHint}
          required
          options={features.map((f, i) => ({ value: String(i + 1), label: t.feature(i + 1, f) }))}
          value={chosen}
          onChange={(v) => set("coreFeature", v)}
          columns="md:grid-cols-3"
        />
      ) : (
        <InfoCard tone="orange">
          <p>{t.noFeatures}</p>
        </InfoCard>
      )}
      <InfoCard title={t.flowTitle}>
        <FlowChips steps={t.flow} label={t.flowTitle} />
      </InfoCard>
      {chosen && <PromptCard code="ABP-4C" title={t.promptTitle} description={t.promptDescription} prompt={abp.A4C(data)} tool="codex" destination={m.abp.destinations.codex} />}
      <Checklist legend={t.checklist} description={t.hint} items={abpChecklistItems("core", m)} value={list("coreChecklist")} onChange={(v) => set("coreChecklist", v)} />
    </>
  );
}

// 4.5 -----------------------------------------------------------------------
export function ConnectVerify() {
  const { m } = useI18n();
  const { data, values, text, list, set } = useAbpStep();
  const t = m.abp.verify;
  const features = appFeatures(data);
  const status = (values.featureStatus && typeof values.featureStatus === "object" ? values.featureStatus : {}) as FeatureStatus;
  return (
    <>
      <Checklist legend={t.checklist} items={abpChecklistItems("verify", m)} value={list("verifyChecklist")} onChange={(v) => set("verifyChecklist", v)} />
      {features.length > 0 && (
        <section className={`${card} space-y-4 p-4 sm:p-5`} aria-labelledby="feature-status">
          <h2 id="feature-status" className="text-lg font-bold">
            {t.statusTitle}
          </h2>
          {features.map((f, i) => (
            <ChoiceGroup
              key={i}
              label={m.abp.core.feature(i + 1, f)}
              options={FEATURE_STATES.map((s) => ({ value: s, label: t.states[s] }))}
              value={status[String(i + 1)] ?? ""}
              onChange={(v) => set("featureStatus", { ...status, [String(i + 1)]: v })}
              columns="grid-cols-3"
            />
          ))}
        </section>
      )}
      <TextArea label={t.remainingLabel} hint={t.remainingHint} value={text("remainingIssues")} onChange={(v) => set("remainingIssues", v)} maxLength={1500} rows={3} />
    </>
  );
}
