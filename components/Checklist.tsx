"use client";

import type { ChecklistItem } from "@/lib/course";
import { CheckIcon } from "./icons";

type Props = {
  legend: string;
  items: ChecklistItem[];
  value: string[];
  onChange: (next: string[]) => void;
  description?: string;
};

/** Accessible checklist (native checkboxes) with a done counter. */
export function Checklist({ legend, items, value, onChange, description }: Props) {
  const done = items.filter((i) => value.includes(i.id)).length;
  function toggle(id: string, checked: boolean) {
    onChange(checked ? [...new Set([...value, id])] : value.filter((v) => v !== id));
  }
  return (
    <fieldset className="rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
      <legend className="sr-only">{legend}</legend>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-base font-bold" aria-hidden="true">
          {legend}
        </p>
        <p className="text-sm font-semibold text-navy-soft">
          {done} of {items.length} done
        </p>
      </div>
      {description && <p className="mb-3 text-sm text-navy-soft">{description}</p>}
      <ul className="space-y-2">
        {items.map((item) => {
          const checked = value.includes(item.id);
          return (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 transition-colors ${
                  checked ? "border-green bg-green-soft" : "border-line hover:bg-sage-soft"
                }`}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={checked}
                  onChange={(e) => toggle(item.id, e.target.checked)}
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue ${
                    checked ? "border-navy bg-navy text-white" : "border-navy/40 bg-white"
                  }`}
                >
                  {checked && <CheckIcon className="size-3.5" />}
                </span>
                <span className="text-[0.95rem]">{item.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
