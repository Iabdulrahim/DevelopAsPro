import { abpText, getDesigns, getPages, type AbpData } from "@/lib/abp/data";
import { designStatus } from "@/lib/abp/designs";
import { getDesignImage } from "@/lib/abp/designs-db";
import { saveCourseProject } from "@/lib/course-projects";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { effectiveAbpPresentation } from "@/lib/presentation/abp-content";
import { abpPresentationFilename, generateAbpPresentation, type DeckImage } from "@/lib/presentation/abp-pptx";
import { ABP_PRESENTATION_STYLES } from "@/lib/presentation/abp-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/abp/presentation — the signed-in ABP student's .pptx (with their approved UI designs). */
export async function GET() {
  const { locale, m } = await getI18n();
  const state = await courseStateForAction("abp").catch(() => null);
  if (!state?.ok) {
    const auth = !state || state.code === "auth";
    return Response.json({ error: auth ? m.actions.expired : m.actions.forbidden }, { status: auth ? 401 : 403 });
  }
  const { user, project, progress, course } = state;
  if (!progress.steps[course.presentationStepId]?.accessible) return Response.json({ error: m.actions.locked }, { status: 403 });

  try {
    const data = project.data as AbpData;
    const content = effectiveAbpPresentation(data, locale);
    const metas = getDesigns(data);
    const designs: (DeckImage | null)[] = await Promise.all(
      getPages(data)
        .slice(0, 3)
        .map(async (p) => {
          const meta = metas[p.id];
          if (!meta || !["approved", "review"].includes(designStatus(data, p.id))) return null;
          const img = await getDesignImage(user.id, p.id);
          return img ? { data: `${img.mime};base64,${Buffer.from(img.bytes).toString("base64")}`, width: meta.width, height: meta.height } : null;
        }),
    );
    const style = abpText(data, "presStyle");
    const buffer = await generateAbpPresentation(content, {
      style: (ABP_PRESENTATION_STYLES as readonly string[]).includes(style) ? style : "Professional",
      author: content.title.studentName || user.displayName,
      locale,
      liveUrl: abpText(data, "liveUrl"),
      designs,
    });

    await saveCourseProject(user.id, "abp", { presentationGeneratedAt: new Date().toISOString() });

    const filename = abpPresentationFilename(content.title.appName, content.title.studentName || user.displayName);
    const ascii = filename.replace(/[^\x20-\x7E]/g, "_");
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[abp presentation] generation failed", { userId: user.id }, err);
    return Response.json({ error: m.actions.pptxFailed }, { status: 500 });
  }
}
