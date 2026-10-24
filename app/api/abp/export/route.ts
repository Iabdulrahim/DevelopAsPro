import { buildBlueprint, packageDesignPath } from "@/lib/abp/blueprint";
import { appName, getPages, getSchema, type AbpData } from "@/lib/abp/data";
import { listDesignImages } from "@/lib/abp/designs-db";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";
import { getAbpPrompts } from "@/lib/prompts/abp";
import { createZip, type ZipEntry } from "@/lib/zip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/abp/export?format=md|json|zip — the signed-in ABP student's Project Blueprint.
 *   md   → PROJECT_BLUEPRINT.md (interface language)
 *   json → project-blueprint.json (English machine keys)
 *   zip  → the Codex project package: blueprint (.md + .json), Codex prompts, suggested SQL and the
 *          APPROVED design images only (nothing is invented or presented as approved when it is not).
 */
export async function GET(request: Request) {
  const { locale, m } = await getI18n();
  const state = await courseStateForAction("abp").catch(() => null);
  if (!state?.ok) {
    const auth = !state || state.code === "auth";
    return Response.json({ error: auth ? m.actions.expired : m.actions.forbidden }, { status: auth ? 401 : 403 });
  }
  const { user, project } = state;
  const data = project.data as AbpData;
  const prompts = getAbpPrompts(locale);
  const format = new URL(request.url).searchParams.get("format") ?? "md";
  const base = `ABP_${(appName(data) || "App").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "App"}`;

  const file = (body: BodyInit, type: string, filename: string) => {
    const ascii = filename.replace(/[^\x20-\x7E]/g, "_");
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  };

  try {
    const blueprintMd = prompts.blueprint(data);
    const blueprintJson = JSON.stringify({ ...buildBlueprint(data), generatedAt: new Date().toISOString() }, null, 2);
    if (format === "md") return file(blueprintMd, "text/markdown; charset=utf-8", `${base}_Blueprint.md`);
    if (format === "json") return file(blueprintJson, "application/json; charset=utf-8", `${base}_Blueprint.json`);
    if (format !== "zip") return Response.json({ error: m.actions.unknownStep }, { status: 400 });

    const images = await listDesignImages(user.id);
    const designFiles: ZipEntry[] = getPages(data).flatMap((p) => {
      const path = packageDesignPath(data, p.id);
      const img = images.find((i) => i.page_id === p.id);
      return path && img ? [{ name: path, data: new Uint8Array(img.bytes) }] : [];
    });
    const entries: ZipEntry[] = [
      { name: "README.md", data: prompts.packageReadme(data, { designs: designFiles.map((f) => f.name) }) },
      { name: "design/PROJECT_BLUEPRINT.md", data: blueprintMd },
      { name: "design/project-blueprint.json", data: blueprintJson },
      { name: "design/prompts/01-frontend.md", data: prompts.A2A(data) },
      { name: "design/prompts/02-database.md", data: prompts.A3B(data) },
      { name: "design/prompts/03-backend-api.md", data: prompts.A4A(data) },
      { name: "design/prompts/04-connect-frontend.md", data: prompts.A4B(data) },
      ...(getSchema(data)?.tables.length ? [{ name: "design/schema.sql", data: prompts.sql(data) }] : []),
      ...designFiles,
    ];
    const zip = createZip(entries);
    return file(zip as unknown as BodyInit, "application/zip", `${base}_Codex_Package.zip`);
  } catch (err) {
    console.error("[abp export] failed", { userId: user.id, format }, err);
    return Response.json({ error: m.abp.fePrompt.failed }, { status: 500 });
  }
}
