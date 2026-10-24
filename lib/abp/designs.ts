/**
 * ABP Workshop 1 · Steps 6–7 — approved UI design images.
 * The image BYTES live in the abp_design_images table (never in JSONB). project_data.designs only
 * holds small metadata written by the server: which version is uploaded, and when/against which
 * design decisions the student approved it. Pure module — safe for client and server.
 */
import { isObject } from "../json-import";
import { coercePageLayouts, coercePagePlan, PAGE_ID, type AbpPage } from "./pages";
import { coerceTheme } from "./theme";

export type AbpDesignMeta = {
  /** Short content hash — changes whenever the image is replaced (used to bust caches). */
  version: string;
  mime: "image/png" | "image/jpeg" | "image/webp";
  size: number;
  width: number;
  height: number;
  uploadedAt: string;
  approvedAt: string | null;
  /** Fingerprint of the page's design decisions at approval time. */
  approvedSpec: string | null;
};

export type AbpDesigns = Record<string, AbpDesignMeta>;

const MIMES = ["image/png", "image/jpeg", "image/webp"] as const;

export function coerceDesigns(value: unknown): AbpDesigns {
  if (!isObject(value)) return {};
  const out: AbpDesigns = {};
  for (const [id, raw] of Object.entries(value).slice(0, 10)) {
    if (!PAGE_ID.test(id) || !isObject(raw)) continue;
    if (typeof raw.version !== "string" || !(MIMES as readonly unknown[]).includes(raw.mime)) continue;
    out[id] = {
      version: raw.version.slice(0, 24),
      mime: raw.mime as AbpDesignMeta["mime"],
      size: Number(raw.size) || 0,
      width: Number(raw.width) || 0,
      height: Number(raw.height) || 0,
      uploadedAt: typeof raw.uploadedAt === "string" ? raw.uploadedAt : "",
      approvedAt: typeof raw.approvedAt === "string" ? raw.approvedAt : null,
      approvedSpec: typeof raw.approvedSpec === "string" ? raw.approvedSpec : null,
    };
  }
  return out;
}

/** FNV-1a 32-bit — a small, deterministic, dependency-free fingerprint (not for security). */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

type DesignInputs = { pagePlan?: unknown; pageLayouts?: unknown; appTheme?: unknown; idea?: unknown };

/** Everything that shapes a page's design. If it changes after approval, the design needs a review. */
export function designFingerprint(d: DesignInputs, pageId: string): string {
  const page = coercePagePlan(d.pagePlan)?.pages.find((p) => p.id === pageId);
  const layout = coercePageLayouts(d.pageLayouts)?.[pageId];
  const theme = coerceTheme(d.appTheme);
  return fnv1a(JSON.stringify({ page: page ? { ...page, id: undefined } : null, layout: layout ?? null, theme }));
}

export type DesignStatus = "missing" | "uploaded" | "approved" | "review";

export function designStatus(d: DesignInputs & { designs?: unknown }, pageId: string): DesignStatus {
  const meta = coerceDesigns(d.designs)[pageId];
  if (!meta) return "missing";
  if (!meta.approvedAt) return "uploaded";
  return meta.approvedSpec && meta.approvedSpec !== designFingerprint(d, pageId) ? "review" : "approved";
}

/** Authenticated image URL. `v` busts the browser cache whenever the image is replaced. */
export function designImageUrl(pageId: string, meta: Pick<AbpDesignMeta, "version">, userId?: number): string {
  const params = new URLSearchParams({ v: meta.version });
  if (userId !== undefined) params.set("user", String(userId));
  return `/api/abp/designs/${encodeURIComponent(pageId)}?${params}`;
}

/** File name used in the Codex package and downloads, e.g. "page-1-home.jpg". */
export function designFileName(page: Pick<AbpPage, "name">, index: number, mime: AbpDesignMeta["mime"]): string {
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const slug = page.name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
  return `page-${index + 1}${slug ? `-${slug}` : ""}.${ext}`;
}

/** The uploaded design of one page, or null. */
export function getDesignMeta(d: { designs?: unknown }, pageId: string): AbpDesignMeta | null {
  return coerceDesigns(d.designs)[pageId] ?? null;
}
