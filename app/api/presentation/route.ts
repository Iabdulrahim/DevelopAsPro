import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { getProject, saveProject } from "@/lib/project";
import { effectiveContent, highlightIndex } from "@/lib/presentation/content";
import { generatePresentation, presentationFilename } from "@/lib/presentation/pptx";
import { val } from "@/lib/project-data";
import { computeProgress, lockModeFromEnv } from "@/lib/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/presentation — builds the signed-in student's .pptx from their saved project,
 * in the student's current interface language (English, or Arabic with an RTL layout).
 */
export async function GET() {
  const { locale, m } = await getI18n();
  const user = await getCurrentUser().catch(() => null);
  if (!user) return Response.json({ error: m.actions.expired }, { status: 401 });

  try {
    const project = await getProject(user.id);
    const progress = computeProgress(project.completed, lockModeFromEnv());
    if (!progress.steps["s4-generate-pptx"]?.accessible) {
      return Response.json({ error: m.actions.pptxLocked }, { status: 403 });
    }

    const data = project.data;
    const content = effectiveContent(data, locale);
    const buffer = await generatePresentation(content, {
      style: val(data, "presStyle") || "Professional",
      highlight: highlightIndex(data),
      author: content.title.studentName || user.displayName,
      locale,
    });

    await saveProject(user.id, { presentationGeneratedAt: new Date().toISOString() });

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
