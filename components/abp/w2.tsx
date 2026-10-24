"use client";

import Link from "next/link";
import { useState } from "react";
import { abpChecklistItems } from "@/lib/abp/course";
import { getDesigns, getIdea, getLayouts, getPages, getTheme } from "@/lib/abp/data";
import { designImageUrl, designStatus } from "@/lib/abp/designs";
import { pageRoutes } from "@/lib/abp/routes";
import { Checklist } from "../Checklist";
import { TextArea } from "../FormField";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckIcon, DownloadIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn, card } from "../ui";
import { useAbpStep } from "../steps/StepContext";
import { AbpSummaryCard } from "./AbpSummaryCard";
import { downloadFromApi } from "./download";
import { LayoutPreview } from "./previews";
import { DesignStatusBadge, EditLink } from "./shared";

// 2.1 -----------------------------------------------------------------------
export function ReviewDesign() {
  const { m } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.review;
  const pages = getPages(data);
  const layouts = getLayouts(data);
  const designs = getDesigns(data);
  const theme = getTheme(data);
  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <AbpSummaryCard data={data} />
      <section className={`${card} space-y-4 p-4 sm:p-5`} aria-labelledby="review-pages">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="review-pages" className="text-lg font-bold">
            {t.pages}
          </h2>
          <EditLink stepId="abp-layouts" label={t.edit} />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pages.map((p, i) => {
            const l = layouts[p.id];
            const meta = designs[p.id];
            const approved = ["approved", "review"].includes(designStatus(data, p.id));
            return (
              <article key={p.id} className="space-y-2 rounded-control border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">
                    <bdi>
                      {m.abp.pages.pageN(i + 1)} · {p.name}
                    </bdi>
                  </h3>
                  <DesignStatusBadge status={designStatus(data, p.id)} />
                </div>
                {meta && approved ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={designImageUrl(p.id, meta)} alt={m.abp.upload.preview(p.name)} className="aspect-[16/10] w-full rounded-control border border-line bg-white object-cover object-top" />
                ) : (
                  <LayoutPreview layout={l?.layout ?? ""} components={l?.components ?? []} theme={theme} />
                )}
                <p dir="auto" className="text-start text-sm text-navy-soft">
                  {p.purpose}
                </p>
                <p className="text-sm">
                  <span className="font-bold">{t.layout}: </span>
                  {l?.layout ? m.abp.layouts[l.layout].title : "—"}
                </p>
                <p className="text-sm">
                  <span className="font-bold">{t.components}: </span>
                  {l?.components.length ? l.components.map((c) => m.abp.components[c].title).join(m.abp.choose.usersSeparator) : "—"}
                </p>
              </article>
            );
          })}
        </div>
      </section>
      {theme && (
        <section className={`${card} p-4 sm:p-5`} aria-labelledby="review-theme">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="review-theme" className="text-lg font-bold">
              {t.theme}
            </h2>
            <EditLink stepId="abp-theme" label={t.edit} />
          </div>
          <ul className="flex flex-wrap gap-3 text-sm">
            {([theme.primary, theme.secondary, theme.background] as const).map((c, i) => (
              <li key={i} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-6 rounded-full border border-line" style={{ background: c }} />
                <span className="font-semibold">{[m.abp.theme.primary, m.abp.theme.secondary, m.abp.theme.background][i]}</span>
                <code>{c}</code>
              </li>
            ))}
            {theme.font && <li className="rounded-full bg-sage-soft px-3 py-1">{m.abp.fonts[theme.font].title}</li>}
            {theme.radius && <li className="rounded-full bg-sage-soft px-3 py-1">{m.abp.radii[theme.radius].title}</li>}
            {theme.style && <li className="rounded-full bg-sage-soft px-3 py-1">{m.abp.styles[theme.style].title}</li>}
            <li className="rounded-full bg-sage-soft px-3 py-1">{m.abp.modes[theme.mode]}</li>
          </ul>
        </section>
      )}
    </>
  );
}

// 2.2 -----------------------------------------------------------------------
export function PrepareFrontend() {
  const { m } = useI18n();
  const { data, list, set } = useAbpStep();
  const t = m.abp.prepare;
  const pages = getPages(data);
  const layouts = getLayouts(data);
  const routes = pageRoutes(data);
  const reuse = [...new Set(pages.flatMap((p) => layouts[p.id]?.components ?? []))];
  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(t.concepts) as (keyof typeof t.concepts)[]).map((k) => (
          <li key={k} className={`${card} p-4`}>
            <p className="font-bold">{t.concepts[k].title}</p>
            <p className="mt-1 text-sm text-navy-soft">{t.concepts[k].text}</p>
          </li>
        ))}
      </ul>
      {pages.length > 0 && (
        <section className={`${card} p-4 sm:p-5`} aria-labelledby="your-app">
          <h2 id="your-app" className="mb-3 text-lg font-bold">
            {t.yourApp}
          </h2>
          <ul className="space-y-2">
            {pages.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                <bdi className="font-semibold">{p.name}</bdi>
                <span className="text-navy-soft">→ {t.route}</span>
                <code>{routes[i]}</code>
              </li>
            ))}
          </ul>
          {reuse.length > 0 && (
            <>
              <p className="mt-4 text-sm font-bold">{t.reuse}</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {reuse.map((c) => (
                  <li key={c} className="rounded-full bg-sage-soft px-3 py-1 text-sm font-semibold">
                    {m.abp.components[c].title}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
      <Checklist legend={t.checklist} items={abpChecklistItems("concepts", m)} value={list("frontendConcepts")} onChange={(v) => set("frontendConcepts", v)} />
    </>
  );
}

// 2.3 -----------------------------------------------------------------------
export function FrontendPrompt() {
  const { m, abp } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.fePrompt;
  const pages = getPages(data);
  const layouts = getLayouts(data);
  const approved = pages.filter((p) => ["approved", "review"].includes(designStatus(data, p.id))).length;
  const [state, setState] = useState<"idle" | "working" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const includes: [string, boolean][] = [
    [t.idea, Boolean(getIdea(data)?.appName)],
    [t.pages, pages.length > 0],
    [t.layouts, pages.length > 0 && pages.every((p) => layouts[p.id]?.layout)],
    [t.theme, Boolean(getTheme(data)?.font)],
    [t.designs(approved, pages.length), pages.length > 0 && approved === pages.length],
  ];

  async function download() {
    setState("working");
    setMessage(null);
    try {
      await downloadFromApi("/api/abp/export?format=zip", "ABP_Codex_Package.zip", t.failed);
      setState("idle");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : t.failed);
    }
  }

  return (
    <>
      <InfoCard title={t.includes}>
        <ul className="flex flex-wrap gap-2">
          {includes.map(([label, ok]) => (
            <li key={label} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${ok ? "border-green bg-green-soft" : "border-danger text-danger"}`}>
              {ok ? <CheckIcon className="size-4" /> : <AlertIcon className="size-4" />} {label}
              {!ok && ` · ${t.missing}`}
            </li>
          ))}
        </ul>
      </InfoCard>
      <HowTo title={m.howTo} steps={t.howTo} />
      <section className="bg-gradient-navy rounded-card p-5 text-white shadow-card sm:p-6" aria-labelledby="package-title">
        <h2 id="package-title" className="text-xl font-bold">
          {t.package}
        </h2>
        <p className="mt-1 text-white/85">{t.packageText}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary} onClick={download} disabled={state === "working"}>
            <DownloadIcon className="size-4" /> {state === "working" ? t.downloading : t.download}
          </button>
          <Link href="/courses/abp/blueprint" className={btn.ghostDark}>
            {t.blueprint}
          </Link>
        </div>
        {message && (
          <p role="alert" className="mt-3 text-sm font-semibold text-orange">
            {message}
          </p>
        )}
      </section>
      <PromptCard code="ABP-2A" title={t.promptTitle} description={t.promptDescription} prompt={abp.A2A(data)} tool="codex" destination={m.abp.destinations.codex} />
    </>
  );
}

// 2.4 -----------------------------------------------------------------------
export function FrontendChecklist() {
  const { m } = useI18n();
  const { list, set } = useAbpStep();
  const t = m.abp.feChecklist;
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <Checklist legend={t.checklist} description={t.hint} items={abpChecklistItems("frontend", m)} value={list("frontendChecklist")} onChange={(v) => set("frontendChecklist", v)} />
    </>
  );
}

// 2.5 -----------------------------------------------------------------------
export function ReviewImprove() {
  const { m, abp } = useI18n();
  const { data, text, set } = useAbpStep();
  const t = m.abp.feImprove;
  const hasIssues = Boolean(text("frontendIssues").trim());
  return (
    <>
      <TextArea label={t.issuesLabel} hint={t.issuesHint} value={text("frontendIssues")} onChange={(v) => set("frontendIssues", v)} maxLength={2000} rows={5} placeholder={t.issuesPlaceholder} />
      {hasIssues ? (
        <PromptCard code="ABP-2B" title={t.promptTitle} description={t.promptDescription} prompt={abp.A2B(data)} tool="codex" destination={m.abp.destinations.codex} />
      ) : (
        <p className="text-sm text-navy-soft">{t.writeFirst}</p>
      )}
      <TextArea label={t.notesLabel} hint={t.notesHint} value={text("frontendNotes")} onChange={(v) => set("frontendNotes", v)} maxLength={2000} rows={3} />
    </>
  );
}
