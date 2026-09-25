import Link from "next/link";
import { chosenProblemText } from "@/lib/course";
import { val, type ProjectData } from "@/lib/project-data";
import { ExternalIcon } from "./icons";
import { card } from "./ui";

/** Compact read-only view of the student's saved idea. */
export function ProjectSummaryCard({
  data,
  editHref,
  title = "Your project",
  compact = false,
}: {
  data: ProjectData;
  editHref?: string;
  title?: string;
  compact?: boolean;
}) {
  const problem = val(data, "bankingProblem") || chosenProblemText(data);
  const rows: [string, string][] = [
    ["Banking problem", problem],
    ["Target user", val(data, "targetUser")],
    ["Solution", val(data, "solution")],
  ];
  const features = [val(data, "feature1"), val(data, "feature2"), val(data, "feature3")].filter(Boolean);
  const url = val(data, "vercelUrl");

  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          {title}
          {val(data, "projectName") && <span className="text-navy-soft">: {val(data, "projectName")}</span>}
        </h2>
        {editHref && (
          <Link href={editHref} className="text-sm font-semibold text-blue underline-offset-4 hover:underline">
            Edit
          </Link>
        )}
      </div>
      <dl className={`grid gap-3 ${compact ? "" : "md:grid-cols-3"}`}>
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-bold uppercase tracking-wide text-navy-muted">{label}</dt>
            <dd className={`mt-0.5 break-words text-sm ${compact ? "" : "line-clamp-4"}`}>{value || <em className="text-navy-muted">Not saved yet</em>}</dd>
          </div>
        ))}
      </dl>
      {features.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-navy-muted">Main features</p>
          <ol className="mt-1 grid gap-1.5 text-sm md:grid-cols-3">
            {features.map((f, i) => (
              <li key={i} className="flex min-w-0 gap-2 rounded-control bg-sage-soft px-2.5 py-1.5">
                <span className="font-bold text-navy">{i + 1}.</span>
                <span className={`break-words ${compact ? "" : "line-clamp-3"}`}>{f}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {url && (
        <p className="mt-3 text-sm">
          <span className="font-bold">Live project: </span>
          <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all font-semibold text-blue underline-offset-4 hover:underline">
            {url} <ExternalIcon className="size-3.5 shrink-0" />
          </a>
        </p>
      )}
    </section>
  );
}
