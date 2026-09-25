/** Shared class names for CamelCode-styled controls. */

const base =
  "inline-flex items-center justify-center gap-2 rounded-control px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 min-h-11";

export const btn = {
  /** Orange with navy text (brand primary accent, AA contrast) */
  primary: `${base} bg-orange text-navy hover:bg-orange-deep`,
  /** Navy */
  secondary: `${base} bg-navy text-white hover:bg-[#1b3a6b]`,
  /** Outline on light surfaces */
  ghost: `${base} border border-line bg-white text-navy hover:bg-sage-soft`,
  /** Outline on dark surfaces */
  ghostDark: `${base} border border-white/30 text-white hover:bg-white/10`,
  purple: `${base} bg-purple text-white hover:bg-[#7a1f77]`,
};

export const card = "rounded-card border border-line bg-white shadow-card";

export const input =
  "w-full rounded-control border border-navy/25 bg-white px-3 py-2.5 text-[0.95rem] text-navy placeholder:text-navy/40 focus:border-blue focus:outline-none focus:ring-2 focus:ring-blue/30";
