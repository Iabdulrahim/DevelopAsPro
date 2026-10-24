import "server-only";
import { createHash } from "node:crypto";
import { db } from "../db";
import type { AbpDesignMeta } from "./designs";
import type { SniffedImage } from "./images";

/**
 * ABP design images: bytes in abp_design_images (bytea, one current image per student page),
 * small metadata in course_projects.project_data.designs[pageId]. Every query is scoped by user_id.
 */

/** Ensures the student's ABP project row exists (so metadata can be written into it). */
async function ensureProject(userId: number) {
  await db()`INSERT INTO course_projects (user_id, course_id) VALUES (${userId}, 'abp') ON CONFLICT (user_id, course_id) DO NOTHING`;
}

/** Stores (or replaces) one page's design and resets its approval. Returns the new metadata. */
export async function saveDesignImage(userId: number, pageId: string, bytes: Uint8Array, image: SniffedImage): Promise<AbpDesignMeta> {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const meta: AbpDesignMeta = {
    version: sha256.slice(0, 16),
    mime: image.mime,
    size: bytes.length,
    width: image.width,
    height: image.height,
    uploadedAt: new Date().toISOString(),
    approvedAt: null,
    approvedSpec: null,
  };
  await ensureProject(userId);
  await db().begin(async (tx) => {
    await tx`
      INSERT INTO abp_design_images (user_id, page_id, mime, bytes, byte_size, width, height, sha256)
      VALUES (${userId}, ${pageId}, ${image.mime}, ${Buffer.from(bytes)}, ${bytes.length}, ${image.width}, ${image.height}, ${sha256})
      ON CONFLICT (user_id, page_id) DO UPDATE SET
        mime = EXCLUDED.mime, bytes = EXCLUDED.bytes, byte_size = EXCLUDED.byte_size,
        width = EXCLUDED.width, height = EXCLUDED.height, sha256 = EXCLUDED.sha256, updated_at = now()`;
    await tx`
      UPDATE course_projects SET
        project_data = jsonb_set(
          CASE WHEN jsonb_typeof(project_data -> 'designs') = 'object' THEN project_data ELSE project_data || '{"designs": {}}'::jsonb END,
          ${tx.array(["designs", pageId])}::text[],
          ${tx.json(meta as never)},
          true),
        updated_at = now()
      WHERE user_id = ${userId} AND course_id = 'abp'`;
  });
  return meta;
}

/**
 * Approve (with the fingerprint of the current design decisions) or un-approve an uploaded design.
 * jsonb_set is strict, so SQL NULLs are written as JSON null (never NULL project_data).
 */
export async function setDesignApproval(userId: number, pageId: string, approvedSpec: string | null): Promise<boolean> {
  const approvedAt = approvedSpec ? new Date().toISOString() : null;
  const rows = await db()`
    UPDATE course_projects SET
      project_data = jsonb_set(
        jsonb_set(project_data, ${db().array(["designs", pageId, "approvedAt"])}::text[], COALESCE(to_jsonb(${approvedAt}::text), 'null'::jsonb), true),
        ${db().array(["designs", pageId, "approvedSpec"])}::text[], COALESCE(to_jsonb(${approvedSpec}::text), 'null'::jsonb), true),
      updated_at = now()
    WHERE user_id = ${userId} AND course_id = 'abp' AND (project_data -> 'designs') ? ${pageId}
    RETURNING id`;
  return rows.length > 0;
}

export type StoredDesign = { mime: string; bytes: Buffer; sha256: string };

export async function getDesignImage(userId: number, pageId: string): Promise<StoredDesign | null> {
  const [row] = await db()<StoredDesign[]>`
    SELECT mime, bytes, sha256 FROM abp_design_images WHERE user_id = ${userId} AND page_id = ${pageId}`;
  return row ?? null;
}

/** All of a student's design images (for the Codex package). */
export async function listDesignImages(userId: number): Promise<(StoredDesign & { page_id: string })[]> {
  return db()<(StoredDesign & { page_id: string })[]>`
    SELECT page_id, mime, bytes, sha256 FROM abp_design_images WHERE user_id = ${userId}`;
}

/**
 * Removes images (and their metadata) of pages the student deleted from the page plan, so at most
 * one image per CURRENT page is stored.
 */
export async function removeOrphanDesigns(userId: number, currentPageIds: string[]): Promise<void> {
  const orphans = await db()<{ page_id: string }[]>`
    SELECT page_id FROM abp_design_images WHERE user_id = ${userId} AND NOT (page_id = ANY(${currentPageIds}))`;
  if (!orphans.length) return;
  const ids = orphans.map((o) => o.page_id);
  await db().begin(async (tx) => {
    await tx`DELETE FROM abp_design_images WHERE user_id = ${userId} AND page_id = ANY(${ids})`;
    for (const id of ids)
      await tx`UPDATE course_projects SET project_data = project_data #- ${tx.array(["designs", id])}::text[] WHERE user_id = ${userId} AND course_id = 'abp'`;
  });
}
