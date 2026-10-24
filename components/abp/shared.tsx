"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { getPages, type AbpData } from "@/lib/abp/data";
import { designStatus } from "@/lib/abp/designs";
import type { ImportResult } from "@/lib/abp/idea";
import { stepHrefById } from "@/lib/courses";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, WandIcon } from "../icons";
import { Rich } from "../Rich";
import { btn, input } from "../ui";

/**
 * Paste box + Auto-Fill for one strict-JSON ChatGPT answer. Import is atomic: `onImport` is only
 * called when parsing AND validation succeeded, so a failed import never changes saved data.
 */
export function JsonImport<T, I>({
  title,
  intro,
  hasValue,
  run,
  describe,
  summary,
  onImport,
}: {
  title: string;
  intro: string;
  hasValue: boolean;
  run: (raw: string) => ImportResult<T, I>;
  describe: (issue: I) => string;
  summary: (value: T) => string;
  onImport: (value: T) => void;
}) {
  const { m } = useI18n();
  const t = m.abp.import;
  const id = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [paste, setPaste] = useState("");
  const [result, setResult] = useState<ImportResult<T, I> | null>(null);
  const [pending, setPending] = useState<T | null>(null);

  function autoFill() {
    const res = run(paste);
    setPending(null);
    if (!res.ok) {
      console.warn("[abp import] failed", { stage: res.stage, issues: res.issues, length: paste.length });
      setResult(res);
      return;
    }
    if (hasValue) {
      setResult(null);
      setPending(res.value); // ask before replacing what the student may have edited
      return;
    }
    apply(res.value);
  }

  function apply(value: T) {
    onImport(value);
    setPending(null);
    setResult({ ok: true, value });
    setPaste("");
  }

  const reason = (stage: string) =>
    stage === "empty" ? t.errorEmpty : stage === "parse" ? t.errorBroken : stage === "extract" ? t.errorNotFound : t.errorInvalid;

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
      <h2 id={`${id}-title`} className="text-lg font-bold">
        {title}
      </h2>
      <p className="text-navy-soft">
        <Rich text={intro} />
      </p>
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
          {t.pasteLabel}
        </label>
        <textarea
          id={id}
          ref={areaRef}
          className={`${input} min-h-36 resize-y font-mono text-[0.85rem] leading-relaxed`}
          dir="ltr"
          rows={7}
          value={paste}
          placeholder={t.pastePlaceholder}
          spellCheck={false}
          onChange={(e) => {
            setPaste(e.target.value);
            setPending(null);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn.primary} onClick={autoFill} disabled={!paste.trim()}>
          <WandIcon className="size-4" /> {t.autoFill}
        </button>
        <button
          type="button"
          className={btn.ghost}
          onClick={() => {
            setPaste("");
            setResult(null);
            setPending(null);
          }}
          disabled={!paste}
        >
          {t.clear}
        </button>
      </div>

      {pending !== null && (
        <div role="alertdialog" aria-labelledby={`${id}-replace`} className="rounded-control border-2 border-orange bg-orange-soft p-3">
          <p id={`${id}-replace`} className="flex items-start gap-2 font-semibold">
            <AlertIcon className="mt-0.5 size-5 shrink-0 text-navy" />
            {t.replaceWarning}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btn.primary} onClick={() => apply(pending)}>
              {t.replaceConfirm}
            </button>
            <button type="button" className={btn.ghost} onClick={() => setPending(null)}>
              {t.cancel}
            </button>
          </div>
        </div>
      )}

      {result?.ok && (
        <div role="status" className="flex items-start gap-2 rounded-control border border-green bg-green-soft p-3">
          <CheckCircleIcon className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-bold">
              <bdi>{summary(result.value)}</bdi>
            </p>
            <p className="text-sm">{t.imported}</p>
          </div>
        </div>
      )}

      {result && !result.ok && (
        <div role="alert" className="rounded-control border-2 border-danger bg-white p-3 text-sm">
          <p className="flex items-start gap-2 font-bold text-danger">
            <AlertIcon className="mt-0.5 size-5 shrink-0" />
            {t.errorTitle}
          </p>
          <p className="mt-1">{reason(result.stage)}</p>
          {result.issues.length > 0 && (
            <>
              <ul className="mt-1 list-disc space-y-0.5 ps-6">
                {result.issues.slice(0, 6).map((issue, i) => (
                  <li key={i}>{describe(issue)}</li>
                ))}
              </ul>
              <p className="mt-2">{t.askAgain}</p>
            </>
          )}
          <p className="mt-2 font-semibold">{t.unchanged}</p>
          <button
            type="button"
            className={`${btn.ghost} mt-2`}
            onClick={() => {
              areaRef.current?.focus();
              areaRef.current?.select();
            }}
          >
            {t.tryAgain}
          </button>
        </div>
      )}
    </section>
  );
}

/** Shown on design-shaping steps when an approved design no longer matches the saved decisions. */
export function DesignChangeNotice({ data }: { data: AbpData }) {
  const { m } = useI18n();
  const pages = getPages(data).filter((p) => designStatus(data, p.id) === "review");
  if (!pages.length) return null;
  return (
    <div role="status" className="flex items-start gap-2 rounded-card border-2 border-orange bg-white p-4 text-sm">
      <AlertIcon className="mt-0.5 size-5 shrink-0 text-orange-deep" />
      <div>
        <p className="font-bold">{m.abp.designNotice.title}</p>
        <p className="mt-0.5">
          <bdi>{m.abp.designNotice.text(pages.map((p) => p.name))}</bdi>
        </p>
        <Link href={stepHrefById("abp-design-upload")} className="mt-1 inline-block font-semibold text-blue hover:underline">
          {m.abp.designNotice.link}
        </Link>
      </div>
    </div>
  );
}

/** Small "Edit" link to an earlier step. */
export function EditLink({ stepId, label }: { stepId: string; label: string }) {
  return (
    <Link href={stepHrefById(stepId)} className="text-sm font-semibold text-blue underline-offset-4 hover:underline">
      {label}
    </Link>
  );
}

/** Status pill that always pairs colour with an icon and text. */
export function DesignStatusBadge({ status }: { status: ReturnType<typeof designStatus> }) {
  const { m } = useI18n();
  const cls =
    status === "approved"
      ? "border-green bg-green-soft"
      : status === "review"
        ? "border-orange bg-orange-soft"
        : status === "uploaded"
          ? "border-blue bg-white"
          : "border-line bg-white text-navy-soft";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      {status === "approved" ? <CheckCircleIcon className="size-3.5" /> : status === "review" ? <AlertIcon className="size-3.5" /> : null}
      {m.abp.status[status]}
    </span>
  );
}
