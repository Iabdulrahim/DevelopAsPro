"use server";

import { ABP_DESIGN_UPLOAD_STEP } from "@/lib/abp/course";
import { getPages, type AbpData } from "@/lib/abp/data";
import { designFingerprint, getDesignMeta } from "@/lib/abp/designs";
import { setDesignApproval } from "@/lib/abp/designs-db";
import { courseStateForAction } from "@/lib/course-state";
import { getI18n } from "@/lib/i18n/server";

export type ApprovalResult = { ok: true } | { ok: false; error: string };

/**
 * The student approves (or un-approves) their own uploaded design. Approval records a fingerprint
 * of the page's current design decisions, so later changes can be flagged for review.
 */
export async function setDesignApprovalAction(pageId: string, approved: boolean): Promise<ApprovalResult> {
  const { m } = await getI18n();
  try {
    const state = await courseStateForAction("abp");
    if (!state.ok) return { ok: false, error: state.code === "auth" ? m.actions.expired : m.actions.forbidden };
    const { user, project, progress } = state;
    if (!progress.steps[ABP_DESIGN_UPLOAD_STEP]?.accessible) return { ok: false, error: m.abp.upload.errors.locked };
    const data = project.data as AbpData;
    if (!getPages(data).some((p) => p.id === pageId) || !getDesignMeta(data, pageId)) return { ok: false, error: m.abp.upload.errors.page };
    const ok = await setDesignApproval(user.id, pageId, approved ? designFingerprint(data, pageId) : null);
    return ok ? { ok: true } : { ok: false, error: m.abp.upload.errors.page };
  } catch (err) {
    console.error("[abp] design approval failed", { pageId }, err);
    return { ok: false, error: m.actions.server };
  }
}
