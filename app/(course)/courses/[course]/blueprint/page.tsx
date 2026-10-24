import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlueprintActions } from "@/components/abp/BlueprintActions";
import { card } from "@/components/ui";
import { getDesigns, getPages, type AbpData } from "@/lib/abp/data";
import { designFileName, designImageUrl, designStatus } from "@/lib/abp/designs";
import { courseHref } from "@/lib/courses";
import { loadCourseState } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { getAbpPrompts } from "@/lib/prompts/abp";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.abp.blueprint.title };
}

/** ABP Project Blueprint: assembled from saved workshop data — copy, download (.md/.json/.zip) and design images. */
export default async function BlueprintPage({ params }: PageProps<"/courses/[course]/blueprint">) {
  const { course: courseParam } = await params;
  if (courseParam !== "abp") notFound();
  const { project } = await loadCourseState(courseParam);
  const { m, locale } = await getI18n();
  const t = m.abp.blueprint;
  const data = project.data as AbpData;
  const markdown = getAbpPrompts(locale).blueprint(data);
  const designs = getDesigns(data);
  const approved = getPages(data).flatMap((p, i) =>
    designs[p.id] && ["approved", "review"].includes(designStatus(data, p.id)) ? [{ page: p, index: i, meta: designs[p.id] }] : [],
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label={m.common.breadcrumb} className="text-sm text-navy-soft">
        <Link href="/courses" className="hover:text-navy hover:underline">
          {m.common.myCourses}
        </Link>{" "}
        /{" "}
        <Link href={courseHref("abp")} className="hover:text-navy hover:underline">
          {m.courses.abp.name}
        </Link>{" "}
        / <span className="font-semibold text-navy">{t.title}</span>
      </nav>
      <header className="bg-gradient-navy rounded-card p-6 text-white shadow-card sm:p-8">
        <h1 className="text-3xl font-black">{t.title}</h1>
        <p className="mt-2 max-w-2xl text-white/85">{t.intro}</p>
        <BlueprintActions markdown={markdown} />
      </header>

      <section className={`${card} p-4 sm:p-5`} aria-labelledby="images-title">
        <h2 id="images-title" className="mb-3 text-lg font-bold">
          {t.images}
        </h2>
        {approved.length ? (
          <ul className="grid gap-4 sm:grid-cols-3">
            {approved.map(({ page, index, meta }) => {
              const file = designFileName(page, index, meta.mime);
              return (
                <li key={page.id} className="overflow-hidden rounded-control border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={designImageUrl(page.id, meta)} alt={m.abp.upload.preview(page.name)} className="aspect-[16/10] w-full bg-white object-cover object-top" />
                  <div className="space-y-1 p-2">
                    <p dir="auto" className="truncate text-start text-sm font-semibold">
                      {page.name}
                    </p>
                    <a
                      href={`${designImageUrl(page.id, meta)}&download=${encodeURIComponent(file)}`}
                      className="text-sm font-semibold text-blue underline-offset-4 hover:underline"
                    >
                      {t.downloadImage(file)}
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-navy-soft">{t.noImages}</p>
        )}
      </section>

      <section className={`${card} p-4 sm:p-5`} aria-labelledby="preview-title">
        <h2 id="preview-title" className="mb-3 text-lg font-bold">
          {t.preview}
        </h2>
        <pre dir="auto" className="max-h-[40rem] overflow-auto whitespace-pre-wrap break-words rounded-control border border-line bg-cream p-4 text-start font-sans text-sm leading-relaxed">
          {markdown}
        </pre>
      </section>

      <Link href={courseHref("abp")} className="inline-block font-semibold text-blue hover:underline">
        {t.back}
      </Link>
    </div>
  );
}
