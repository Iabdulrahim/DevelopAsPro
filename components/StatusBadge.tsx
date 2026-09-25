import type { SessionStatus } from "@/lib/progress";
import { CheckIcon, CircleIcon, LockIcon, PlayIcon } from "./icons";

export type BadgeStatus = SessionStatus | "current";

/** Solid fills for badges placed on dark (navy) surfaces, where translucent tints lose contrast. */
const SOLID: Partial<Record<BadgeStatus, string>> = {
  completed: "bg-green text-navy border-green",
  "in-progress": "bg-orange text-navy border-orange",
  current: "bg-orange text-navy border-orange",
};

const STYLES: Record<BadgeStatus, { label: string; className: string; Icon: typeof CheckIcon }> = {
  completed: { label: "Completed", className: "bg-green-soft text-navy border-green", Icon: CheckIcon },
  "in-progress": { label: "In progress", className: "bg-orange-soft text-navy border-orange", Icon: PlayIcon },
  current: { label: "Current step", className: "bg-orange-soft text-navy border-orange", Icon: PlayIcon },
  "not-started": { label: "Not started", className: "bg-white text-navy-soft border-line", Icon: CircleIcon },
  locked: { label: "Locked", className: "bg-sage-soft text-navy-soft border-sage", Icon: LockIcon },
};

/** Status always shown as icon + text (never colour alone). */
export function StatusBadge({ status, label, onDark = false }: { status: BadgeStatus; label?: string; onDark?: boolean }) {
  const s = STYLES[status];
  const cls = (onDark && SOLID[status]) || s.className;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <s.Icon className="size-3.5" />
      {label ?? s.label}
    </span>
  );
}
