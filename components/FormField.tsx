"use client";

import { useId } from "react";
import { useI18n } from "./I18nProvider";
import { input } from "./ui";

type Common = {
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
};

function Required() {
  const { m } = useI18n();
  return <span className="ms-1 font-normal text-navy-muted">{m.common.required}</span>;
}

function Label({ id, label, required }: { id: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
      {label}
      {required ? <Required /> : null}
    </label>
  );
}

function Hint({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-sm text-navy-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({
  label,
  hint,
  required,
  error,
  value,
  onChange,
  maxLength,
  placeholder,
  type = "text",
  inputMode,
  ltr,
}: Common & {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  placeholder?: string;
  type?: "text" | "url";
  inputMode?: "url" | "text";
  /** Technical values (routes, identifiers) always read left-to-right. */
  ltr?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <Label id={id} label={label} required={required} />
      {hint && <Hint id={id} hint={hint} />}
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        className={input}
        dir={type === "url" || ltr ? "ltr" : value ? "auto" : undefined}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? true : undefined}
      />
      {error && <Hint id={id} error={error} />}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  required,
  error,
  value,
  onChange,
  maxLength,
  placeholder,
  rows = 4,
  mono,
}: Common & {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  placeholder?: string;
  rows?: number;
  mono?: boolean;
}) {
  const id = useId();
  const nearLimit = maxLength && value.length > maxLength * 0.85;
  return (
    <div>
      <Label id={id} label={label} required={required} />
      {hint && <Hint id={id} hint={hint} />}
      <textarea
        id={id}
        className={`${input} min-h-24 resize-y leading-relaxed ${mono ? "font-mono text-[0.85rem]" : ""}`}
        dir={value ? "auto" : undefined}
        value={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? true : undefined}
      />
      {maxLength ? (
        <p className={`mt-1 text-end text-xs ${nearLimit ? "font-semibold text-navy" : "text-navy-muted"}`}>
          {value.length.toLocaleString()} / {maxLength.toLocaleString()}
        </p>
      ) : null}
      {error && <Hint id={id} error={error} />}
    </div>
  );
}

/** Radio group rendered as selectable cards/pills. */
export function ChoiceGroup({
  label,
  hint,
  required,
  options,
  value,
  onChange,
  columns = "sm:grid-cols-3",
}: Common & {
  options: readonly { value: string; label: string; description?: string }[];
  value: string;
  onChange: (v: string) => void;
  columns?: string;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-navy">
        {label}
        {required ? <Required /> : null}
      </legend>
      {hint && <p className="mb-2 text-sm text-navy-soft">{hint}</p>}
      <div className={`grid gap-2 ${/(^|\s)grid-cols-/.test(columns) ? "" : "grid-cols-1"} ${columns}`}>
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={`relative flex cursor-pointer flex-col rounded-control border-2 bg-white px-3 py-2.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue ${
                checked ? "border-orange bg-orange-soft" : "border-line hover:border-navy/30"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span className="flex items-center gap-2 text-[0.95rem] font-semibold">
                <span
                  aria-hidden="true"
                  className={`flex size-4 shrink-0 items-center justify-center rounded-full border-2 ${
                    checked ? "border-navy" : "border-navy/40"
                  }`}
                >
                  {checked && <span className="size-2 rounded-full bg-navy" />}
                </span>
                {o.label}
              </span>
              {o.description && <span className="mt-1 ps-6 text-sm text-navy-soft">{o.description}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
