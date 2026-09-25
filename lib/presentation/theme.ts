/**
 * PPTX colour themes — every colour comes from the CamelCode palette (Brand Book §2).
 * Hex values without "#", as pptxgenjs expects.
 */
import type { PresentationStyle } from "./types";

export const BRAND = {
  navy: "0E1F39",
  orange: "FCAD0F",
  orangeDeep: "F39B22",
  sage: "D0DBD3",
  cream: "FCF5F0",
  blue: "295AA6",
  purple: "91278E",
  green: "8DC63F",
  lime: "A3E349",
  white: "FFFFFF",
  /** Midpoint of the approved navy → blue gradient, used for cards on dark slides */
  navyMid: "1B3A6B",
} as const;

export const FONT = "Roboto";
export const FONT_AR = "Montserrat-Arabic";

export type SlideTheme = {
  dark: boolean;
  bg: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string; // text colour on accent fills
  secondary: string;
  card: string;
  cardLine: string;
  number: string; // large decorative slide numbers
  decorations: boolean;
};

export const THEMES: Record<PresentationStyle, SlideTheme> = {
  Professional: {
    dark: false,
    bg: BRAND.white,
    title: BRAND.navy,
    text: BRAND.navy,
    muted: "4A5870",
    accent: BRAND.orange,
    accentText: BRAND.navy,
    secondary: BRAND.blue,
    card: BRAND.cream,
    cardLine: BRAND.sage,
    number: BRAND.sage,
    decorations: true,
  },
  Modern: {
    dark: false,
    bg: BRAND.cream,
    title: BRAND.navy,
    text: BRAND.navy,
    muted: "4A5870",
    accent: BRAND.blue,
    accentText: BRAND.white,
    secondary: BRAND.orangeDeep,
    card: BRAND.white,
    cardLine: BRAND.sage,
    number: BRAND.sage,
    decorations: true,
  },
  Minimal: {
    dark: false,
    bg: BRAND.white,
    title: BRAND.navy,
    text: BRAND.navy,
    muted: "4A5870",
    accent: BRAND.orange,
    accentText: BRAND.navy,
    secondary: BRAND.navy,
    card: BRAND.white,
    cardLine: BRAND.sage,
    number: "EEF2EF",
    decorations: false,
  },
  Technology: {
    dark: true,
    bg: BRAND.navy,
    title: BRAND.white,
    text: BRAND.white,
    muted: BRAND.sage,
    accent: BRAND.orange,
    accentText: BRAND.navy,
    secondary: BRAND.lime,
    card: BRAND.navyMid,
    cardLine: BRAND.blue,
    number: BRAND.navyMid,
    decorations: true,
  },
  Banking: {
    dark: false,
    bg: BRAND.sage,
    title: BRAND.navy,
    text: BRAND.navy,
    muted: "33455F",
    accent: BRAND.green,
    accentText: BRAND.navy,
    secondary: BRAND.navy,
    card: BRAND.white,
    cardLine: BRAND.white,
    number: BRAND.cream,
    decorations: true,
  },
};

export function themeFor(style: string): SlideTheme {
  return THEMES[style as PresentationStyle] ?? THEMES.Professional;
}
