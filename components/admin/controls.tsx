"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import {
  createStudentsAction,
  enrollExistingAction,
  resetPasswordAction,
  setEnrollmentAction,
  setStudentActiveAction,
  type AdminResult,
} from "@/app/admin/actions";
import type { CourseId } from "@/lib/courses";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, PlusIcon, TrashIcon } from "../icons";
import { btn, input } from "../ui";

/** Success / error line under an admin form (status is text + icon, never colour alone). */
export function Notice({ result }: { result: { ok: boolean; text: string } | null }) {
  if (!result) return null;
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-control border-2 p-3 text-sm font-medium ${result.ok ? "border-green bg-green-soft text-navy" : "border-danger bg-white text-danger"}`}
    >
      {result.ok ? <CheckCircleIcon className="mt-0.5 size-4 shrink-0" /> : <AlertIcon className="mt-0.5 size-4 shrink-0" />}
      {result.text}
    </p>
  );
}

const toNotice = (r: AdminResult) => ({ ok: r.ok, text: r.ok ? r.message : r.error });

/** A destructive action that asks "are you sure?" inline before running. */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  danger = true,
}: {
  label: string;
  question: string;
  onConfirm: () => Promise<void>;
  danger?: boolean;
}) {
  const { m } = useI18n();
  const id = useId();
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  if (!asking)
    return (
      <button type="button" className={btn.ghost} onClick={() => setAsking(true)}>
        {danger && <TrashIcon className="size-4" />} {label}
      </button>
    );
  return (
    <div role="alertdialog" aria-labelledby={id} className="rounded-control border-2 border-orange bg-orange-soft p-3">
      <p id={id} className="flex items-start gap-2 text-sm font-semibold">
        <AlertIcon className="mt-0.5 size-4 shrink-0" /> {question}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className={btn.secondary}
          disabled={pending}
          onClick={() =>
            start(async () => {
              await onConfirm();
              setAsking(false);
            })
          }
        >
          {pending ? m.common.saving : m.common.confirm}
        </button>
        <button type="button" className={btn.ghost} onClick={() => setAsking(false)} disabled={pending}>
          {m.common.cancel}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bulk student creation

type Row = { username: string; password: string; displayName: string };
const emptyRow = (): Row => ({ username: "", password: "", displayName: "" });

export function BulkStudentsForm({ course, courseLabel }: { course: CourseId; courseLabel: string }) {
  const { m } = useI18n();
  const t = m.admin.bulk;
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => Array.from({ length: 4 }, emptyRow));
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const update = (i: number, patch: Partial<Row>) => {
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
    setRowErrors((e) => {
      const next = { ...e };
      delete next[i];
      return next;
    });
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return; // never send the same batch twice
    setResult(null);
    start(async () => {
      const res = await createStudentsAction(course, rows).catch(() => ({ ok: false as const, error: m.admin.errors.server }));
      if (res.ok) {
        setRows(Array.from({ length: 4 }, emptyRow));
        setRowErrors({});
        setResult({ ok: true, text: res.message });
        router.refresh();
      } else {
        setRowErrors(("rowErrors" in res && res.rowErrors) || {});
        setResult({ ok: false, text: res.error });
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <h3 className="text-lg font-bold">{t.title(courseLabel)}</h3>
        <p className="mt-1 text-sm text-navy-soft">{t.intro}</p>
        <p className="mt-1 text-sm text-navy-soft">{t.rules}</p>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[36rem] border-separate border-spacing-y-2 text-sm">
          <thead>
            <tr className="text-start">
              <th scope="col" className="w-12 px-1 text-start font-bold">
                <span className="sr-only">#</span>
              </th>
              <th scope="col" className="px-1 text-start font-bold">
                {t.username}
              </th>
              <th scope="col" className="px-1 text-start font-bold">
                {t.password}
              </th>
              <th scope="col" className="px-1 text-start font-bold">
                {t.displayName}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const error = rowErrors[i];
              const errId = `row-${i}-error`;
              return (
                <tr key={i} className="align-top">
                  <th scope="row" className="px-1 pt-3 text-start font-semibold text-navy-soft">
                    {i + 1}
                  </th>
                  <td className="px-1">
                    <input
                      aria-label={`${t.row(i + 1)}: ${t.username}`}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errId : undefined}
                      className={`${input} ${error ? "border-danger" : ""}`}
                      dir="ltr"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={40}
                      value={row.username}
                      onChange={(e) => update(i, { username: e.target.value })}
                    />
                    {error && (
                      <p id={errId} className="mt-1 text-xs font-semibold text-danger">
                        <AlertIcon className="me-1 inline size-3.5" />
                        {error}
                      </p>
                    )}
                  </td>
                  <td className="px-1">
                    <input
                      aria-label={`${t.row(i + 1)}: ${t.password}`}
                      className={input}
                      dir="ltr"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={200}
                      value={row.password}
                      onChange={(e) => update(i, { password: e.target.value })}
                    />
                  </td>
                  <td className="px-1">
                    <input
                      aria-label={`${t.row(i + 1)}: ${t.displayName}`}
                      className={input}
                      dir="auto"
                      autoComplete="off"
                      maxLength={80}
                      value={row.displayName}
                      onChange={(e) => update(i, { displayName: e.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn.ghost} onClick={() => setRows((r) => [...r, emptyRow()])} disabled={rows.length >= 100}>
          <PlusIcon className="size-4" /> {t.addRow}
        </button>
        <button
          type="button"
          className={btn.ghost}
          onClick={() => {
            setRows((r) => r.slice(0, -1));
            setRowErrors((e) => {
              const next = { ...e };
              delete next[rows.length - 1];
              return next;
            });
          }}
          disabled={rows.length <= 1}
        >
          <TrashIcon className="size-4" /> {t.removeRow}
        </button>
        <button type="submit" className={`${btn.primary} ms-auto`} disabled={pending}>
          {pending ? t.creating : t.create}
        </button>
      </div>
      <Notice result={result} />
    </form>
  );
}

// ---------------------------------------------------------------------------

export function AssignStudentForm({ course }: { course: CourseId }) {
  const { m } = useI18n();
  const t = m.admin.course;
  const router = useRouter();
  const id = useId();
  const [username, setUsername] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await enrollExistingAction(course, username).catch(() => ({ ok: false as const, error: m.admin.errors.server }));
          setResult(toNotice(res));
          if (res.ok) {
            setUsername("");
            router.refresh();
          }
        });
      }}
    >
      <h3 className="text-lg font-bold">{t.assignTitle}</h3>
      <p className="text-sm text-navy-soft">{t.assignHint}</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
            {t.assignLabel}
          </label>
          <input id={id} className={input} dir="ltr" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} maxLength={40} />
        </div>
        <button type="submit" className={btn.secondary} disabled={pending || !username.trim()}>
          {pending ? t.assigning : t.assignButton}
        </button>
      </div>
      <Notice result={result} />
    </form>
  );
}

// ---------------------------------------------------------------------------

export function EnrollmentControl({ userId, course, courseLabel, state }: { userId: number; course: CourseId; courseLabel: string; state: "active" | "removed" | "none" }) {
  const { m } = useI18n();
  const t = m.admin.student;
  const router = useRouter();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = async (active: boolean) => {
    const res = await setEnrollmentAction(userId, course, active).catch(() => ({ ok: false as const, error: m.admin.errors.server }));
    setResult(toNotice(res));
    if (res.ok) router.refresh();
  };
  return (
    <div className="space-y-2">
      {state === "active" ? (
        <ConfirmButton label={t.remove} question={t.confirmRemove(courseLabel)} onConfirm={() => run(false)} />
      ) : (
        <button type="button" className={btn.secondary} disabled={pending} onClick={() => start(() => run(true))}>
          <PlusIcon className="size-4" /> {state === "removed" ? t.enrolAgain : t.enrol}
        </button>
      )}
      <Notice result={result} />
    </div>
  );
}

export function ResetPasswordForm({ userId }: { userId: number }) {
  const { m } = useI18n();
  const t = m.admin.student.password;
  const a = useId();
  const b = useId();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (pw !== again) return setResult({ ok: false, text: t.mismatch });
        start(async () => {
          const res = await resetPasswordAction(userId, pw).catch(() => ({ ok: false as const, error: m.admin.errors.server }));
          setResult(toNotice(res));
          if (res.ok) {
            setPw("");
            setAgain("");
          }
        });
      }}
    >
      <p className="text-sm text-navy-soft">{t.hint}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={a} className="mb-1.5 block text-sm font-bold">
            {t.label}
          </label>
          <input id={a} className={input} dir="ltr" type="text" autoComplete="off" spellCheck={false} maxLength={200} value={pw} onChange={(e) => setPw(e.target.value)} />
        </div>
        <div>
          <label htmlFor={b} className="mb-1.5 block text-sm font-bold">
            {t.repeat}
          </label>
          <input id={b} className={input} dir="ltr" type="text" autoComplete="off" spellCheck={false} maxLength={200} value={again} onChange={(e) => setAgain(e.target.value)} />
        </div>
      </div>
      <button type="submit" className={btn.secondary} disabled={pending || !pw}>
        {pending ? t.saving : t.submit}
      </button>
      <Notice result={result} />
    </form>
  );
}

export function AccountStatusControl({ userId, active }: { userId: number; active: boolean }) {
  const { m } = useI18n();
  const t = m.admin.student.account;
  const router = useRouter();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = async (next: boolean) => {
    const res = await setStudentActiveAction(userId, next).catch(() => ({ ok: false as const, error: m.admin.errors.server }));
    setResult(toNotice(res));
    if (res.ok) router.refresh();
  };
  return (
    <div className="space-y-3">
      <p className="text-sm">{active ? t.active : t.inactive}</p>
      {active ? (
        <ConfirmButton label={t.deactivate} question={t.confirmDeactivate} onConfirm={() => run(false)} />
      ) : (
        <button type="button" className={btn.secondary} disabled={pending} onClick={() => start(() => run(true))}>
          {t.activate}
        </button>
      )}
      <Notice result={result} />
    </div>
  );
}

/** "Add Students" button that opens the bulk-creation form. */
export function AddStudentsPanel({ course, courseLabel, startOpen = false }: { course: CourseId; courseLabel: string; startOpen?: boolean }) {
  const { m } = useI18n();
  const [open, setOpen] = useState(startOpen);
  return open ? (
    <div className="space-y-3">
      <BulkStudentsForm course={course} courseLabel={courseLabel} />
      <button type="button" className={btn.ghost} onClick={() => setOpen(false)}>
        {m.admin.course.closeAdd}
      </button>
    </div>
  ) : (
    <button type="button" className={btn.primary} onClick={() => setOpen(true)}>
      <PlusIcon className="size-4" /> {m.admin.course.addStudents}
    </button>
  );
}
