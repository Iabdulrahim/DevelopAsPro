"use client";

import { abpText, getDesigns, getIdea, getPages, type AbpData } from "@/lib/abp/data";
import { designImageUrl, designStatus } from "@/lib/abp/designs";
import { useI18n } from "../I18nProvider";
import { ExternalIcon } from "../icons";
import { card } from "../ui";
import { DesignStatusBadge, EditLink } from "./shared";

/** Read-only view of the student's ABP app (idea, features, pages + designs). Student text is shown as saved. */
export function AbpSummaryCard({ data: raw, compact = false }: { data: Record<string, unknown>; compact?: boolean }) {
  const data = raw as AbpData;
  const { m } = useI18n();
  const t = m.abp.summaryCard;
  const idea = getIdea(data);
  const pages = getPages(data);
  const designs = getDesigns(data);
  const url = abpText(data, "liveUrl");

  if (!idea?.appName && !abpText(data, "ideaChoice")) {
    return (
      <section className={`${card} p-4 sm:p-5`}>
        <h2 className="text-lg font-bold">{t.title}</h2>
        <p className="mt-1 text-sm text-navy-soft">{t.noIdea}</p>
      </section>
    );
  }

  const rows: [string, string][] = [
    [m.abp.idea.fields.problem, idea?.problem || abpText(data, "ideaProblem")],
    [m.abp.idea.fields.targetUsers, idea?.targetUsers || abpText(data, "ideaUsers")],
    [m.abp.idea.fields.solution, idea?.solution ?? ""],
  ];

  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          {t.title}
          {idea?.appName && (
            <span className="text-navy-soft">
              : <bdi>{idea.appName}</bdi>
            </span>
          )}
        </h2>
        <EditLink stepId="abp-idea-refine" label={t.edit} />
      </div>
      <dl className={`grid gap-3 ${compact ? "" : "md:grid-cols-3"}`}>
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-bold uppercase tracking-wide text-navy-muted">{label}</dt>
            <dd dir="auto" className={`mt-0.5 break-words text-start text-sm ${compact ? "" : "line-clamp-4"}`}>
              {value || <em className="text-navy-muted">{m.common.notSavedYet}</em>}
            </dd>
          </div>
        ))}
      </dl>
      {idea && idea.mainFeatures.some(Boolean) && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-navy-muted">{t.features}</p>
          <ol className="mt-1 grid gap-1.5 text-sm md:grid-cols-3">
            {idea.mainFeatures.filter(Boolean).map((f, i) => (
              <li key={i} className="flex min-w-0 gap-2 rounded-control bg-sage-soft px-2.5 py-1.5">
                <span className="font-bold text-navy">{i + 1}.</span>
                <span dir="auto" className="break-words text-start">
                  {f}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {pages.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wide text-navy-muted">{t.pages}</p>
          <ul className="mt-1 grid gap-3 sm:grid-cols-3">
            {pages.map((p) => {
              const meta = designs[p.id];
              return (
                <li key={p.id} className="overflow-hidden rounded-control border border-line bg-cream">
                  {meta ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={designImageUrl(p.id, meta)} alt={m.abp.upload.preview(p.name)} className="aspect-[16/10] w-full bg-white object-cover object-top" loading="lazy" />
                  ) : (
                    <div className="aspect-[16/10] w-full bg-sage-soft" aria-hidden="true" />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2">
                    <span dir="auto" className="min-w-0 truncate text-sm font-semibold">
                      {p.name}
                    </span>
                    <DesignStatusBadge status={designStatus(data, p.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {url && (
        <p className="mt-3 text-sm">
          <span className="font-bold">{t.liveApp} </span>
          <a href={url} target="_blank" rel="noopener noreferrer" dir="ltr" className="inline-flex items-center gap-1 break-all font-semibold text-blue underline-offset-4 hover:underline">
            {url} <ExternalIcon className="size-3.5 shrink-0" />
          </a>
        </p>
      )}
    </section>
  );
}
