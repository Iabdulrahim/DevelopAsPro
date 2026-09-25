"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "./icons";

type Props = {
  text: string;
  label?: string;
  className: string;
  /** Called when the clipboard API fails, so the caller can select the text for manual copy. */
  onFallback?: () => void;
  onCopied?: () => void;
};

export function CopyButton({ text, label = "Copy Prompt", className, onFallback, onCopied }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(text);
      setState("copied");
      onCopied?.();
    } catch {
      setState("failed");
      onFallback?.();
    }
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  return (
    <button type="button" onClick={copy} className={className} aria-live="polite">
      {state === "copied" ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
      {state === "copied" ? "Copied" : state === "failed" ? "Select & copy manually" : label}
    </button>
  );
}
