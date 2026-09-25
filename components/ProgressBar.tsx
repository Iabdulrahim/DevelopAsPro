type Props = { percent: number; label?: string; tone?: "light" | "dark"; className?: string };

export function ProgressBar({ percent, label = "Course progress", tone = "light", className = "" }: Props) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className={className}>
      <div className={`mb-1.5 flex items-baseline justify-between text-sm ${tone === "dark" ? "text-white/85" : "text-navy-soft"}`}>
        <span className="font-medium">{label}</span>
        <span className={`font-bold ${tone === "dark" ? "text-white" : "text-navy"}`}>{value}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`h-2.5 w-full overflow-hidden rounded-full ${tone === "dark" ? "bg-white/15" : "bg-sage"}`}
      >
        <div className="bg-gradient-orange h-full rounded-full transition-[width] duration-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
