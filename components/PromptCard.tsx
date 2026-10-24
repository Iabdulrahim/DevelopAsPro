"use client";

import { useRef, useState } from "react";
import { CopyButton } from "./CopyButton";
import { useI18n } from "./I18nProvider";
import { ChatIcon, CodeIcon, ExternalIcon, ImageIcon, InfoIcon } from "./icons";
import { Rich } from "./Rich";
import { btn } from "./ui";

/** "image" = a ChatGPT prompt that asks for a generated UI design image. */
export type PromptTool = "chatgpt" | "codex" | "image";

type Props = {
  code: string; // e.g. "S1-A"
  title: string;
  description: string;
  prompt: string;
  tool: PromptTool;
  /** Where to paste, e.g. "Paste into a NEW ChatGPT conversation." (may use **bold**) */
  destination: string;
};

/**
 * Distinct "prompt" card: navy panel, tool chip (orange = ChatGPT, purple = Codex),
 * paste destination, the prompt itself and a Copy button. Copying never modifies the prompt.
 * The prompt is generated in the active language, so its block follows the page direction.
 */
export function PromptCard({ code, title, description, prompt, tool, destination }: Props) {
  const { m, prompts, abp } = useI18n();
  const preRef = useRef<HTMLPreElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [fallback, setFallback] = useState(false);
  const isCodex = tool === "codex";
  const long = prompt.split("\n").length > 18 || prompt.length > 1400;
  const missingContext = prompt.includes(prompts.MISSING) || prompt.includes(abp.MISSING);

  function selectPrompt() {
    setExpanded(true);
    setFallback(true);
    const el = preRef.current;
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    el.focus();
  }

  return (
    <section aria-label={m.prompt.region(code, title)} className="overflow-hidden rounded-card border border-navy bg-navy text-white shadow-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
            isCodex ? "bg-purple text-white" : "bg-orange text-navy"
          }`}
        >
          {isCodex ? <CodeIcon className="size-3.5" /> : tool === "image" ? <ImageIcon className="size-3.5" /> : <ChatIcon className="size-3.5" />}
          {isCodex ? m.prompt.codex : tool === "image" ? m.prompt.chatgptImage : m.prompt.chatgpt}
        </span>
        <span dir="ltr" className="rounded-full border border-white/25 px-2 py-0.5 font-mono text-xs text-white/80">
          {code}
        </span>
        <h2 className="w-full text-lg font-bold sm:w-auto sm:flex-1">{title}</h2>
      </div>

      <div className="space-y-3 px-4 py-4 sm:px-5">
        <p className="text-sm text-white/85">{description}</p>
        <p className="flex items-start gap-2 rounded-control bg-white/8 px-3 py-2 text-sm font-medium text-orange">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          <span>
            <Rich text={destination} />
          </span>
        </p>
        {missingContext && <p className="rounded-control border border-orange/60 px-3 py-2 text-sm text-white">{m.prompt.missing}</p>}

        <div className="relative">
          <pre
            ref={preRef}
            tabIndex={0}
            aria-label={m.prompt.textLabel(code)}
            className={`overflow-y-auto whitespace-pre-wrap break-words rounded-control border border-white/10 bg-[#081427] p-3 font-sans text-[0.85rem] leading-relaxed text-white/95 sm:p-4 ${
              long && !expanded ? "max-h-72" : ""
            }`}
          >
            {prompt}
          </pre>
          {long && !expanded && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 rounded-b-control bg-linear-to-t from-[#081427] to-transparent" />
          )}
        </div>
        {fallback && (
          <p role="status" className="text-sm text-orange">
            {m.prompt.fallback}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <CopyButton
            text={prompt}
            label={isCodex ? m.prompt.copyCodex : m.prompt.copy}
            className={isCodex ? btn.purple : btn.primary}
            onFallback={selectPrompt}
            onCopied={() => setFallback(false)}
          />
          {!isCodex && (
            <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" className={btn.ghostDark}>
              {m.prompt.openChatGPT} <ExternalIcon className="size-4" />
              <span className="sr-only">{m.common.opensNewTab}</span>
            </a>
          )}
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="ms-auto text-sm font-medium text-white/80 underline-offset-4 hover:underline"
            >
              {expanded ? m.prompt.showLess : m.prompt.showMore}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
