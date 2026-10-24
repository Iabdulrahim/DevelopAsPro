"use client";

import { useState } from "react";
import { CopyButton } from "../CopyButton";
import { useI18n } from "../I18nProvider";
import { DownloadIcon } from "../icons";
import { btn } from "../ui";
import { downloadFromApi } from "./download";

/** Copy / download buttons of the Project Blueprint page. */
export function BlueprintActions({ markdown }: { markdown: string }) {
  const { m } = useI18n();
  const t = m.abp.blueprint;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function get(format: "md" | "json" | "zip", fallback: string) {
    setBusy(format);
    setError(null);
    try {
      await downloadFromApi(`/api/abp/export?format=${format}`, fallback, m.abp.fePrompt.failed);
    } catch (err) {
      setError(err instanceof Error ? err.message : m.abp.fePrompt.failed);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-5 space-y-2">
      <div className="flex flex-wrap gap-2">
        <CopyButton text={markdown} label={t.copy} className={btn.primary} />
        <button type="button" className={btn.ghostDark} disabled={busy !== null} onClick={() => get("md", "ABP_Blueprint.md")}>
          <DownloadIcon className="size-4" /> {t.md}
        </button>
        <button type="button" className={btn.ghostDark} disabled={busy !== null} onClick={() => get("json", "ABP_Blueprint.json")}>
          <DownloadIcon className="size-4" /> {t.json}
        </button>
        <button type="button" className={btn.ghostDark} disabled={busy !== null} onClick={() => get("zip", "ABP_Codex_Package.zip")}>
          <DownloadIcon className="size-4" /> {busy === "zip" ? m.abp.fePrompt.downloading : t.zip}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-orange">
          {error}
        </p>
      )}
    </div>
  );
}
