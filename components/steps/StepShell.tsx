"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveStepAction, type SaveResult } from "@/app/(course)/actions";
import type { CourseId } from "@/lib/courses";
import { formatTime } from "@/lib/i18n/config";
import { useI18n } from "../I18nProvider";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, SaveIcon } from "../icons";
import { StatusBadge } from "../StatusBadge";
import { btn } from "../ui";
import { StepBody } from "./registry";
import { StepContext, type StepContextValue, type StepExtras } from "./StepContext";

export type StepMeta = {
  id: string;
  course: CourseId;
  session: number;
  /** "Session 2" / "Workshop 2" in the interface language */
  unitLabel: string;
  sessionTitle: string;
  label: string;
  title: string;
  summary: string;
  output: string;
  fields: readonly string[];
  /** Completed through its own in-step button (e.g. Submit) instead of "Save & Continue". */
  ownCompletion: boolean;
};

type Props = {
  step: StepMeta;
  crumbs: { courseName: string; courseHref: string; unitHref: string };
  savedData: Record<string, unknown>;
  completed: boolean;
  prevHref?: string;
  nextTitle?: string;
  extras: StepExtras;
  rail: React.ReactNode;
};

type Status = "saved" | "dirty" | "saving" | "error";

const AUTOSAVE_MS = 1200;

export function StepShell({ step, crumbs, savedData, completed, prevHref, nextTitle, extras, rail }: Props) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const connectionError = m.shell.connectionProblem;
  const initial = useMemo(() => {
    const v: Record<string, unknown> = {};
    for (const k of step.fields) if (savedData[k] !== undefined) v[k] = savedData[k];
    return v;
  }, [step.fields, savedData]);

  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [status, setStatus] = useState<Status>("saved");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; auth?: boolean } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const valuesRef = useRef(values);
  const version = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef<Promise<SaveResult> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hasFields = step.fields.length > 0;

  const update = useCallback((patch: Record<string, unknown>) => {
    setValues((prev) => {
      const next = { ...prev, ...patch };
      valuesRef.current = next;
      return next;
    });
    version.current += 1;
    setStatus("dirty");
    setError(null);
    setConfirm(null);
  }, []);

  /** Sends the current values. Serialised: waits for any save already in flight. */
  const send = useCallback(
    async (complete: boolean, confirmed = false): Promise<SaveResult> => {
      if (inFlight.current) await inFlight.current.catch(() => undefined);
      const sentVersion = version.current;
      setStatus("saving");
      const p = saveStepAction({ courseId: step.course, stepId: step.id, values: valuesRef.current, complete, confirmed }).catch(
        (): SaveResult => ({ ok: false, code: "server", error: connectionError }),
      );
      inFlight.current = p;
      const res = await p;
      inFlight.current = null;
      if (res.ok) {
        savedVersion.current = Math.max(savedVersion.current, sentVersion);
        setSavedAt(res.savedAt);
        setStatus(version.current > sentVersion ? "dirty" : "saved");
      } else if (res.code === "confirm" || res.code === "validation") {
        // Values were not written when validation stops completion — save them as a draft.
        if (complete) {
          const draft = await saveStepAction({ courseId: step.course, stepId: step.id, values: valuesRef.current, complete: false }).catch(() => null);
          if (draft?.ok) {
            savedVersion.current = Math.max(savedVersion.current, sentVersion);
            setSavedAt(draft.savedAt);
          }
          setStatus(version.current > savedVersion.current ? "dirty" : "saved");
        } else setStatus("error");
      } else {
        setStatus("error");
      }
      return res;
    },
    [step.id, step.course, connectionError],
  );

  // Debounced autosave
  useEffect(() => {
    if (status !== "dirty" || !hasFields) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await send(false);
      if (!res.ok && "error" in res) setError({ message: res.error, auth: res.code === "auth" });
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer.current);
  }, [values, status, hasFields, send]);

  // Warn before closing the tab with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (version.current > savedVersion.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  async function saveOnly() {
    clearTimeout(timer.current);
    const res = await send(false);
    if (!res.ok && "error" in res) setError({ message: res.error, auth: res.code === "auth" });
  }

  async function saveAndContinue(confirmed = false) {
    clearTimeout(timer.current);
    setBusy(true);
    setError(null);
    const res = await send(true, confirmed);
    setBusy(false);
    if (res.ok) {
      setConfirm(null);
      router.push(res.nextHref ?? crumbs.courseHref);
      router.refresh();
    } else if (res.code === "confirm") setConfirm(res.warning);
    else setError({ message: res.error, auth: res.code === "auth" });
  }

  async function goBack() {
    if (!prevHref) return;
    if (version.current > savedVersion.current) await send(false);
    router.push(prevHref);
  }

  const data = useMemo(() => ({ ...savedData, ...values }), [savedData, values]);

  const ctx: StepContextValue<Record<string, unknown>, string> = {
    course: step.course,
    values,
    data,
    text: (k) => (typeof values[k] === "string" ? (values[k] as string) : ""),
    list: (k) => (Array.isArray(values[k]) ? (values[k] as string[]) : []),
    set: (k, v) => update({ [k]: v }),
    setMany: (patch) => update(patch),
    extras,
    completed,
    saveNow: async () => {
      clearTimeout(timer.current);
      const res = await send(false);
      return res.ok;
    },
  };

  const statusText =
    status === "saving"
      ? m.shell.saving
      : status === "dirty"
        ? m.shell.unsaved
        : status === "error"
          ? m.shell.failed
          : savedAt
            ? m.shell.allSaved(formatTime(savedAt, locale))
            : completed
              ? m.shell.saved
              : hasFields
                ? m.shell.autosaveOn
                : "";

  return (
    <StepContext.Provider value={ctx}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-6 pt-5 sm:px-6">
        <nav aria-label={m.common.breadcrumb} className="mb-3 text-sm text-navy-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/courses" className="hover:text-navy hover:underline">
                {m.common.myCourses}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={crumbs.courseHref} className="hover:text-navy hover:underline">
                {crumbs.courseName}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={crumbs.unitHref} className="hover:text-navy hover:underline">
                {step.unitLabel}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-navy">
              {m.common.step(step.label)}
            </li>
          </ol>
        </nav>

        {rail}

        <header className="relative mt-4 overflow-hidden rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
          <div className="pointer-events-none absolute -end-6 -top-4 hidden opacity-90 sm:block rtl:-scale-x-100" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/chevron-outline.png" alt="" className="h-28 w-auto" />
          </div>
          <p className="text-sm font-semibold text-navy-soft">
            {step.unitLabel} · {step.sessionTitle}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-display rounded-control bg-navy px-2.5 pt-1 text-xl leading-7 font-extrabold text-orange">
              {step.label}
            </span>
            <h1 className="text-2xl font-bold sm:text-3xl">{step.title}</h1>
            {completed && <StatusBadge status="completed" />}
          </div>
          <p className="mt-3 max-w-3xl text-[1.02rem] text-navy-soft">{step.summary}</p>
          <p className="mt-3 inline-flex max-w-full items-start gap-2 rounded-control bg-sage-soft px-3 py-1.5 text-sm">
            <span className="font-bold">{m.shell.output}</span>
            <span>{step.output}</span>
          </p>
        </header>

        <div className="mt-6 space-y-6">
          <StepBody id={step.id} />
        </div>

        {confirm && (
          <div role="alertdialog" aria-labelledby="confirm-title" className="mt-6 rounded-card border-2 border-orange bg-white p-4 shadow-card sm:p-5">
            <p id="confirm-title" className="flex items-start gap-2 font-semibold">
              <AlertIcon className="mt-0.5 size-5 shrink-0 text-orange-deep" />
              {confirm}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn.primary} onClick={() => saveAndContinue(true)} disabled={busy}>
                {m.shell.confirmYes}
              </button>
              <button type="button" className={btn.ghost} onClick={() => setConfirm(null)}>
                {m.shell.confirmNo}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-6 flex items-start gap-2 rounded-card border-2 border-danger bg-white p-4 text-sm font-medium text-danger">
            <AlertIcon className="mt-0.5 size-5 shrink-0" />
            <span>
              {error.message}{" "}
              {error.auth && (
                <a href="/login?expired=1" className="font-bold underline">
                  {m.shell.loginAgain}
                </a>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-20 mt-auto border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          {prevHref ? (
            <button type="button" onClick={goBack} className={btn.ghost}>
              <ArrowLeftIcon className="size-4" /> {m.common.back}
            </button>
          ) : (
            <Link href={crumbs.unitHref} className={btn.ghost}>
              <ArrowLeftIcon className="size-4" /> {step.unitLabel}
            </Link>
          )}
          <p
            className={`order-last w-full text-xs sm:order-none sm:ms-2 sm:w-auto sm:flex-1 sm:text-sm ${
              status === "error" ? "font-semibold text-danger" : "text-navy-soft"
            }`}
            aria-live="polite"
          >
            {status === "saved" && savedAt && <CheckIcon className="me-1 inline size-4 text-navy" />}
            {statusText}
          </p>
          <div className="ms-auto flex flex-wrap gap-2">
            {hasFields && (
              <button type="button" onClick={saveOnly} className={btn.ghost} disabled={status === "saving"}>
                <SaveIcon className="size-4" /> {status === "error" ? m.common.retrySave : m.common.save}
              </button>
            )}
            {!step.ownCompletion && (
              <button
                type="button"
                onClick={() => saveAndContinue(false)}
                className={btn.primary}
                disabled={busy || status === "saving"}
                title={nextTitle ? m.shell.next(nextTitle) : undefined}
              >
                {busy ? m.common.saving : hasFields ? m.common.saveAndContinue : m.common.continue}
                <ArrowRightIcon className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </StepContext.Provider>
  );
}
