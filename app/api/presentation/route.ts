import { saveCourseProject } from "@/lib/course-projects";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { effectiveContent, highlightIndex } from "@/lib/presentation/content";
import { generatePresentation, presentationFilename } from "@/lib/presentation/pptx";
import { val, type ProjectData } from "@/lib/project-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/presentation — builds the signed-in QIIB student's .pptx from their saved project,
 * in the student's current interface language (English, or Arabic with an RTL layout).
 * (ABP decks: /api/abp/presentation.)
 */
export async function GET() {
  const { locale, m } = await getI18n();
  const state = await courseStateForAction("qiib").catch(() => null);
  if (!state?.ok) {
    const auth = !state || state.code === "auth";
    return Response.json({ error: auth ? m.actions.expired : m.actions.forbidden }, { status: auth ? 401 : 403 });
  }
  const { user, project, progress, course } = state;

  try {
    if (!progress.steps[course.presentationStepId]?.accessible) {
      return Response.json({ error: m.actions.pptxLocked }, { status: 403 });
    }

    const data = project.data as ProjectData;
    const content = effectiveContent(data, locale);
    const buffer = await generatePresentation(content, {
      style: val(data, "presStyle") || "Professional",
      highlight: highlightIndex(data),
      author: content.title.studentName || user.displayName,
      locale,
    });

    await saveCourseProject(user.id, "qiib", { presentationGeneratedAt: new Date().toISOString() });

    const filename = presentationFilename(content.title.projectName, content.title.studentName || user.displayName);
    const ascii = filename.replace(/[^\x20-\x7E]/g, "_");
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[presentation] generation failed", { userId: user.id }, err);
    return Response.json({ error: m.actions.pptxFailed }, { status: 500 });
  }
}
