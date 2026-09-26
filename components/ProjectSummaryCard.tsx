"use client";

import Link from "next/link";
import { chosenProblemText } from "@/lib/course";
import { val, type ProjectData } from "@/lib/project-data";
import { useI18n } from "./I18nProvider";
import { ExternalIcon } from "./icons";
import { card } from "./ui";

/** Compact read-only view of the student's saved idea. Student text is shown exactly as saved. */
export function ProjectSummaryCard({
  data,
  editHref,
  title,
  compact = false,
}: {
  data: ProjectData;
  editHref?: string;
  title?: string;
  compact?: boolean;
}) {
  const { m } = useI18n();
  const problem = val(data, "bankingProblem") || chosenProblemText(data, m);
  const rows: [string, string][] = [
    [m.summary.problem, problem],
    [m.summary.targetUser, val(data, "targetUser")],
    [m.summary.solution, val(data, "solution")],
  ];
  const features = [val(data, "feature1"), val(data, "feature2"), val(data, "feature3")].filter(Boolean);
  const url = val(data, "vercelUrl");
  const name = val(data, "projectName");

  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          {title ?? m.summary.title}
          {name && (
            <span className="text-navy-soft">
              : <bdi>{name}</bdi>
            </span>
          )}
        </h2>
        {editHref && (
          <Link href={editHref} className="text-sm font-semibold text-blue underline-offset-4 hover:underline">
            {m.common.edit}
          </Link>
        )}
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
      {features.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-navy-muted">{m.summary.features}</p>
          <ol className="mt-1 grid gap-1.5 text-sm md:grid-cols-3">
            {features.map((f, i) => (
              <li key={i} className="flex min-w-0 gap-2 rounded-control bg-sage-soft px-2.5 py-1.5">
                <span className="font-bold text-navy">{i + 1}.</span>
                <span dir="auto" className={`break-words text-start ${compact ? "" : "line-clamp-3"}`}>
                  {f}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {url && (
        <p className="mt-3 text-sm">
          <span className="font-bold">{m.summary.liveProject} </span>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="inline-flex items-center gap-1 break-all font-semibold text-blue underline-offset-4 hover:underline"
          >
            {url} <ExternalIcon className="size-3.5 shrink-0" />
          </a>
        </p>
      )}
    </section>
  );
}
