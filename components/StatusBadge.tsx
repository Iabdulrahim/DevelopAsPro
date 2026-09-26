"use client";

import type { SessionStatus } from "@/lib/progress";
import { useI18n } from "./I18nProvider";
import { CheckIcon, CircleIcon, LockIcon, PlayIcon } from "./icons";

export type BadgeStatus = SessionStatus | "current";

/** Solid fills for badges placed on dark (navy) surfaces, where translucent tints lose contrast. */
const SOLID: Partial<Record<BadgeStatus, string>> = {
  completed: "bg-green text-navy border-green",
  "in-progress": "bg-orange text-navy border-orange",
  current: "bg-orange text-navy border-orange",
};

const STYLES: Record<BadgeStatus, { key: "completed" | "inProgress" | "current" | "notStarted" | "locked"; className: string; Icon: typeof CheckIcon }> = {
  completed: { key: "completed", className: "bg-green-soft text-navy border-green", Icon: CheckIcon },
  "in-progress": { key: "inProgress", className: "bg-orange-soft text-navy border-orange", Icon: PlayIcon },
  current: { key: "current", className: "bg-orange-soft text-navy border-orange", Icon: PlayIcon },
  "not-started": { key: "notStarted", className: "bg-white text-navy-soft border-line", Icon: CircleIcon },
  locked: { key: "locked", className: "bg-sage-soft text-navy-soft border-sage", Icon: LockIcon },
};

/** Status always shown as icon + text (never colour alone). */
export function StatusBadge({ status, label, onDark = false }: { status: BadgeStatus; label?: string; onDark?: boolean }) {
  const { m } = useI18n();
  const s = STYLES[status];
  const cls = (onDark && SOLID[status]) || s.className;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <s.Icon className="size-3.5" />
      {label ?? m.status[s.key]}
    </span>
  );
}
