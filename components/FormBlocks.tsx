"use client";

import { useState } from "react";
import { textToList } from "@/lib/json-import";
import { TextArea } from "./FormField";
import { PlusIcon, TrashIcon } from "./icons";
import { btn } from "./ui";

/**
 * Building blocks for editable structured forms (the QIIB Final Project Plan and the ABP builders).
 */

/** A list edited as a textarea, one item per line. Keeps the typed text while editing. */
export function ListField({
  label,
  value,
  onChange,
  rows = 3,
  hint,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  rows?: number;
  hint?: string;
  placeholder?: string;
}) {
  const joined = value.join("\n");
  const [draft, setDraft] = useState(joined);
  const [synced, setSynced] = useState(joined);
  if (joined !== synced) {
    // Changed from outside (a row above was removed, or an import) — show the new value.
    setSynced(joined);
    setDraft(joined);
  }
  return (
    <TextArea
      label={label}
      hint={hint}
      placeholder={placeholder}
      value={draft}
      rows={rows}
      maxLength={6000}
      onChange={(v) => {
        const next = textToList(v);
        setDraft(v);
        setSynced(next.join("\n"));
        onChange(next);
      }}
    />
  );
}

export function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <legend className="float-start mb-1 w-full text-base font-bold text-navy">{title}</legend>
      {hint && <p className="clear-both text-sm text-navy-soft">{hint}</p>}
      <div className="clear-both space-y-3">{children}</div>
    </fieldset>
  );
}

export function Item({
  title,
  onRemove,
  removeLabel,
  actions,
  children,
}: {
  title: React.ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3 rounded-control border border-line bg-cream p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        <div className="flex flex-wrap gap-2">
          {actions}
          {onRemove && (
            <button type="button" className={`${btn.ghost} min-h-9 px-3 py-1.5`} onClick={onRemove}>
              <TrashIcon className="size-4" /> {removeLabel}
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

export function AddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={btn.ghost} onClick={onClick} disabled={disabled}>
      <PlusIcon className="size-4" /> {label}
    </button>
  );
}

export const replaceAt = <T,>(items: T[], index: number, value: T) => items.map((x, i) => (i === index ? value : x));
export const removeAt = <T,>(items: T[], index: number) => items.filter((_, i) => i !== index);
export const moveAt = <T,>(items: T[], index: number, delta: number) => {
  const to = index + delta;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
};
