"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { setDesignApprovalAction } from "@/app/(course)/abp-actions";
import type { AbpPage } from "@/lib/abp/pages";
import { designImageUrl, type AbpDesignMeta, type DesignStatus } from "@/lib/abp/designs";
import { formatDateTime } from "@/lib/i18n/config";
import { CopyButton } from "../CopyButton";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, LockIcon, UploadIcon } from "../icons";
import { btn, card } from "../ui";
import { ImageReadError, prepareDesignImage } from "./prepareImage";
import { DesignStatusBadge } from "./shared";

/** One page in Step 1.7: copy prompt → upload → preview → approve (or replace). */
export function DesignUploader({
  page,
  index,
  meta,
  status,
  locked,
  prompt,
}: {
  page: AbpPage;
  index: number;
  meta: AbpDesignMeta | null;
  status: DesignStatus;
  locked: boolean;
  prompt: string;
}) {
  const { m, locale } = useI18n();
  const t = m.abp.upload;
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"idle" | "preparing" | "uploading">("idle");
  const [error, setError] = useState<string | null>(null);
  const [approving, startApproval] = useTransition();

  async function upload(file: File) {
    setError(null);
    setPhase("preparing");
    try {
      const blob = await prepareDesignImage(file);
      setPhase("uploading");
      const body = new FormData();
      body.append("file", blob, file.name || "design");
      const res = await fetch(`/api/abp/designs/${encodeURIComponent(page.id)}`, { method: "POST", body });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) throw new Error(json?.error || t.errors.server);
      router.refresh();
    } catch (err) {
      setError(err instanceof ImageReadError ? (err.message === "tooLarge" ? t.errors.tooLarge : t.errors.read) : err instanceof Error ? err.message : t.errors.server);
    } finally {
      setPhase("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function approve(next: boolean) {
    setError(null);
    startApproval(async () => {
      const res = await setDesignApprovalAction(page.id, next).catch(() => ({ ok: false as const, error: t.errors.server }));
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  }

  const busy = phase !== "idle";
  const name = page.name || m.abp.pages.pageN(index + 1);

  return (
    <article className={`${card} overflow-hidden`} aria-labelledby={`${inputId}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-4 py-3 sm:px-5">
        <h2 id={`${inputId}-title`} className="font-bold">
          <bdi>{t.page(index + 1, name)}</bdi>
        </h2>
        <DesignStatusBadge status={status} />
      </div>
      <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-[1.2fr_1fr]">
        <div>
          {meta ? (
            <a href={designImageUrl(page.id, meta)} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={designImageUrl(page.id, meta)} alt={t.preview(name)} className="max-h-[28rem] w-full rounded-control border border-line bg-white object-contain" />
            </a>
          ) : (
            <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed border-line bg-sage-soft p-4 text-center text-sm text-navy-soft">
              {locked ? <LockIcon className="size-6" /> : <UploadIcon className="size-6" />}
              <span>{locked ? t.waitPrevious(index) : t.accepted}</span>
            </div>
          )}
        </div>
        <div className="space-y-3">
          {locked && !meta ? (
            <p className="flex items-start gap-2 rounded-control bg-sage-soft p-3 text-sm">
              <LockIcon className="mt-0.5 size-4 shrink-0" /> {t.waitPrevious(index)}
            </p>
          ) : (
            <>
              <CopyButton text={prompt} label={t.copyPrompt} className={btn.ghost} />
              <div>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void upload(f);
                  }}
                />
                <label htmlFor={inputId} className={`${meta ? btn.ghost : btn.secondary} cursor-pointer has-[:disabled]:opacity-50`} aria-disabled={busy}>
                  <UploadIcon className="size-4" />
                  {phase === "preparing" ? t.optimizing : phase === "uploading" ? t.uploading : meta ? t.replace : t.choose}
                </label>
                <p className="mt-1 text-xs text-navy-soft">{t.accepted}</p>
              </div>
              {meta && status === "uploaded" && (
                <button type="button" className={btn.primary} onClick={() => approve(true)} disabled={approving || busy}>
                  <CheckCircleIcon className="size-4" /> {t.approve}
                </button>
              )}
              {meta && status === "review" && (
                <div className="space-y-2 rounded-control border-2 border-orange bg-orange-soft p-3 text-sm">
                  <p className="flex items-start gap-2">
                    <AlertIcon className="mt-0.5 size-4 shrink-0" /> {t.review}
                  </p>
                  <button type="button" className={btn.primary} onClick={() => approve(true)} disabled={approving || busy}>
                    <CheckCircleIcon className="size-4" /> {t.approveAgain}
                  </button>
                </div>
              )}
              {meta?.approvedAt && (status === "approved" || status === "review") && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold" suppressHydrationWarning>
                    <CheckCircleIcon className="size-4" /> {t.approvedOn(formatDateTime(meta.approvedAt, locale))}
                  </span>
                  <button type="button" className="font-semibold text-blue underline-offset-4 hover:underline" onClick={() => approve(false)} disabled={approving || busy}>
                    {t.unapprove}
                  </button>
                </div>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-control border-2 border-danger bg-white p-3 text-sm font-medium text-danger">
              <AlertIcon className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
