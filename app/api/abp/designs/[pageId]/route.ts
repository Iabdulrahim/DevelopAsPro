import { ABP_DESIGN_UPLOAD_STEP } from "@/lib/abp/course";
import { getPages, type AbpData } from "@/lib/abp/data";
import { getDesignImage, removeOrphanDesigns, saveDesignImage } from "@/lib/abp/designs-db";
import { canReadDesign, IMAGE_LIMITS, validateImageUpload } from "@/lib/abp/images";
import { PAGE_ID } from "@/lib/abp/pages";
import { getCurrentUser } from "@/lib/auth";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET  /api/abp/designs/:pageId[?user=ID] — a private design image. Owner only; an admin may pass
 *      ?user= to review a student's design (read-only).
 * POST /api/abp/designs/:pageId — upload or replace the signed-in student's design for one page
 *      (multipart field "file"). The type is checked from the file's bytes; SVG and other formats
 *      are rejected. Replacing an image resets its approval.
 */

export async function GET(request: Request, ctx: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await ctx.params;
  const user = await getCurrentUser().catch(() => null);
  if (!user) return new Response(null, { status: 401 });
  if (!PAGE_ID.test(pageId)) return new Response(null, { status: 404 });

  const params = new URL(request.url).searchParams;
  const requested = params.get("user");
  // ?download=<file name> → save as a file (name restricted to safe characters)
  const download = (params.get("download") ?? "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 80);
  const ownerId = requested ? Number(requested) : user.id;
  if (!Number.isInteger(ownerId) || ownerId <= 0 || !canReadDesign(user, ownerId)) return new Response(null, { status: 403 });

  try {
    const image = await getDesignImage(ownerId, pageId);
    if (!image) return new Response(null, { status: 404 });
    const etag = `"${image.sha256}"`;
    const headers = {
      "Content-Type": image.mime,
      "Cache-Control": "private, max-age=3600",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": download ? `attachment; filename="${download}"` : `inline; filename="design-${pageId}"`,
    };
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
    return new Response(new Uint8Array(image.bytes), { headers });
  } catch (err) {
    console.error("[abp designs] read failed", { ownerId, pageId }, err);
    return new Response(null, { status: 500 });
  }
}

export async function POST(request: Request, ctx: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await ctx.params;
  const { m } = await getI18n();
  const e = m.abp.upload.errors;
  const fail = (error: string, status: number) => Response.json({ error }, { status });

  const state = await courseStateForAction("abp").catch(() => null);
  if (!state?.ok) return state && state.code === "forbidden" ? fail(m.actions.forbidden, 403) : fail(m.actions.expired, 401);
  const { user, project, progress } = state;
  if (!progress.steps[ABP_DESIGN_UPLOAD_STEP]?.accessible) return fail(e.locked, 403);

  const pages = getPages(project.data as AbpData);
  if (!PAGE_ID.test(pageId) || !pages.some((p) => p.id === pageId)) return fail(e.page, 404);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > IMAGE_LIMITS.maxBytes + 256 * 1024) return fail(e.tooLarge, 413);

  try {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail(e.type, 400);
    if (file.size > IMAGE_LIMITS.maxBytes) return fail(e.tooLarge, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateImageUpload(bytes);
    if (!check.ok) return fail(e[check.error], check.error === "tooLarge" ? 413 : 400);

    const meta = await saveDesignImage(user.id, pageId, bytes, check.image);
    await removeOrphanDesigns(
      user.id,
      pages.map((p) => p.id),
    );
    return Response.json({ ok: true, meta });
  } catch (err) {
    console.error("[abp designs] upload failed", { userId: user.id, pageId }, err);
    return fail(e.server, 500);
  }
}
