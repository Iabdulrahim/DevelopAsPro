import "server-only";
import QRCode from "qrcode";
import type { Locale } from "../i18n/config";
import { getMessages } from "../i18n/messages";
import type { AbpPresContent } from "./abp-types";
import {
  asset,
  card,
  CHEVRON_RATIO,
  CONTENT_W,
  contentSlide,
  createBaseDeck,
  isArabicText,
  label,
  LOGO_RATIO,
  MARGIN,
  own,
  rect,
  sizeFor,
  sys,
  W,
  type BaseDeck,
} from "./pptx";
import { BRAND, FONT } from "./theme";

/**
 * The ABP final presentation (7 slides, 16:9) — CamelCode-branded, no QIIB / banking branding.
 * Reuses the shared deck helpers of lib/presentation/pptx.ts (RTL mirroring with X(), sys() for
 * system text, own() for student text). Approved UI design images are placed on the pages slide.
 */

export type DeckImage = { data: string; width: number; height: number };
export type AbpPptxOptions = { style: string; author: string; locale: Locale; liveUrl: string; designs: (DeckImage | null)[] };

type Labels = ReturnType<typeof getMessages>["abp"]["presentation"]["slides"];

/** Fits an image inside a box, keeping its aspect ratio (logos/designs are never distorted). */
function fit(img: DeckImage, boxW: number, boxH: number) {
  const ratio = img.width / img.height;
  let w = boxW;
  let h = w / ratio;
  if (h > boxH) {
    h = boxH;
    w = h * ratio;
  }
  return { w, h, dx: (boxW - w) / 2, dy: (boxH - h) / 2 };
}

function titleSlide(d: BaseDeck, L: Labels, c: AbpPresContent, fallbackName: string) {
  const s = d.pptx.addSlide();
  s.addImage({ data: asset("gradient-navy.png"), x: 0, y: 0, w: W, h: 7.5, sizing: { type: "cover", w: W, h: 7.5 } });
  const lw = 0.6 * LOGO_RATIO;
  s.addImage({ data: asset("logo-full.png"), x: d.X(MARGIN, lw), y: 0.55, w: lw, h: 0.6 });
  const big = 3.6 * CHEVRON_RATIO;
  s.addImage({ data: asset("chevron-solid.png"), x: d.X(10.55, big), y: 2.3, w: big, h: 3.6, flipH: d.rtl });
  s.addText(L.titleKicker, sys(d, { x: d.X(MARGIN, 9.5), y: 1.98, w: 9.5, h: 0.42, fontSize: d.rtl ? 15 : 14, bold: true, color: BRAND.orange, charSpacing: d.rtl ? 0 : 2 }));
  const name = c.title.appName || fallbackName;
  s.addText(name, own(d, name, { x: d.X(MARGIN, 8.5), y: 2.45, w: 8.5, h: 1.55, fontSize: sizeFor(name, [[16, 60], [26, 48], [40, 40]], 34), bold: true, color: BRAND.white, valign: "middle", fit: "shrink" }));
  if (c.title.tagline)
    s.addText(c.title.tagline, own(d, c.title.tagline, { x: d.X(MARGIN, 8.3), y: 4.05, w: 8.3, h: 0.9, fontSize: sizeFor(c.title.tagline, [[60, 24], [90, 20]], 18), color: BRAND.orange, fit: "shrink" }));
  rect(d, s, MARGIN, 5.2, 0.8, 0.06, BRAND.orange);
  if (c.title.studentName) {
    const labelW = 0.35 + L.presentedBy.length * 0.13;
    s.addText(L.presentedBy, sys(d, { x: d.X(MARGIN, labelW), y: 5.4, w: labelW, h: 0.45, fontSize: 20, color: BRAND.sage }));
    s.addText(c.title.studentName, own(d, c.title.studentName, { x: d.X(MARGIN + labelW, 8.5 - labelW), y: 5.4, w: 8.5 - labelW, h: 0.45, fontSize: 20, bold: true, color: BRAND.white, fit: "shrink" }));
  }
  s.addText(L.platform, sys(d, { x: d.X(MARGIN, 6), y: 6.55, w: 6, h: 0.35, fontSize: 13, color: BRAND.sage }));
}

function problemSlide(d: BaseDeck, L: Labels, c: AbpPresContent, n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.problem.kicker, L.problem.title);
  card(d, s, MARGIN, 1.85, 7.45, 4.75);
  rect(d, s, MARGIN, 1.85, 0.09, 4.75, t.accent);
  label(d, s, L.problem.problem, MARGIN + 0.4, 2.1, 6.75);
  const p = c.problem.problem || "—";
  s.addText(p, own(d, p, { x: d.X(MARGIN + 0.4, 6.75), y: 2.45, w: 6.75, h: 3.9, fontSize: sizeFor(p, [[110, 28], [170, 23], [220, 20]], 18), bold: true, fit: "shrink" }));
  const rx = MARGIN + 7.75;
  const rw = CONTENT_W - 7.75;
  card(d, s, rx, 1.85, rw, 4.75, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(d, s, L.problem.audience, rx + 0.35, 2.1, rw - 0.7, BRAND.orange);
  const u = c.problem.audience || "—";
  s.addText(u, own(d, u, { x: d.X(rx + 0.35, rw - 0.7), y: 2.5, w: rw - 0.7, h: 3.8, fontSize: sizeFor(u, [[80, 26], [130, 21]], 18), color: BRAND.white, fit: "shrink" }));
}

function solutionSlide(d: BaseDeck, L: Labels, c: AbpPresContent, n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.solution.kicker, L.solution.title);
  card(d, s, MARGIN, 1.85, CONTENT_W, 1.9);
  rect(d, s, MARGIN, 1.85, 0.09, 1.9, t.accent);
  label(d, s, L.solution.solution, MARGIN + 0.4, 2.05, CONTENT_W - 0.8);
  const sol = c.solution.solution || "—";
  s.addText(sol, own(d, sol, { x: d.X(MARGIN + 0.4, CONTENT_W - 0.8), y: 2.4, w: CONTENT_W - 0.8, h: 1.2, fontSize: sizeFor(sol, [[120, 24], [200, 20]], 17), bold: true, fit: "shrink" }));
  label(d, s, L.solution.features, MARGIN, 4.0, CONTENT_W);
  const features = c.solution.features.length ? c.solution.features : ["—"];
  const gap = 0.3;
  const cw = (CONTENT_W - gap * (features.length - 1)) / features.length;
  features.forEach((f, i) => {
    const x = MARGIN + i * (cw + gap);
    const fill = i === 0 ? t.accent : t.dark ? BRAND.blue : BRAND.navy;
    const fg = i === 0 ? t.accentText : BRAND.white;
    card(d, s, x, 4.4, cw, 2.2, { fill, line: fill });
    s.addText(String(i + 1), sys(d, { x: d.X(x + 0.3, 0.6), y: 4.55, w: 0.6, h: 0.6, fontSize: 24, bold: true, color: fg, rtlMode: false }));
    s.addText(f, own(d, f, { x: d.X(x + 0.3, cw - 0.6), y: 5.15, w: cw - 0.6, h: 1.3, fontSize: sizeFor(f, [[40, 20], [70, 16]], 14), bold: true, color: fg, fit: "shrink" }));
  });
}

function pagesSlide(d: BaseDeck, L: Labels, c: AbpPresContent, designs: (DeckImage | null)[], n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.pages.kicker, L.pages.title);
  const pages = c.pages.length ? c.pages : [{ name: "—", purpose: "" }];
  const gap = 0.3;
  const cw = (CONTENT_W - gap * (pages.length - 1)) / pages.length;
  pages.forEach((p, i) => {
    const x = MARGIN + i * (cw + gap);
    card(d, s, x, 1.85, cw, 4.75);
    const boxH = 3.1;
    const img = designs[i];
    if (img) {
      const f = fit(img, cw - 0.4, boxH);
      s.addImage({ data: img.data, x: d.X(x + 0.2 + f.dx, f.w), y: 2.05 + f.dy, w: f.w, h: f.h });
    } else {
      rect(d, s, x + 0.2, 2.05, cw - 0.4, boxH, t.dark ? BRAND.navy : BRAND.sage);
      s.addText(L.pages.noDesign, sys(d, { x: d.X(x + 0.3, cw - 0.6), y: 2.05 + boxH / 2 - 0.3, w: cw - 0.6, h: 0.6, fontSize: 13, align: "center", valign: "middle", color: t.muted }));
    }
    s.addText(p.name || "—", own(d, p.name || "—", { x: d.X(x + 0.25, cw - 0.5), y: 5.3, w: cw - 0.5, h: 0.45, fontSize: 17, bold: true, color: t.title, fit: "shrink" }));
    if (p.purpose) s.addText(p.purpose, own(d, p.purpose, { x: d.X(x + 0.25, cw - 0.5), y: 5.75, w: cw - 0.5, h: 0.75, fontSize: sizeFor(p.purpose, [[60, 13]], 11), color: t.muted, fit: "shrink" }));
  });
}

function databaseSlide(d: BaseDeck, L: Labels, c: AbpPresContent, n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.database.kicker, L.database.title);
  card(d, s, MARGIN, 1.85, CONTENT_W, 1.3);
  rect(d, s, MARGIN, 1.85, 0.09, 1.3, t.accent);
  const sum = c.database.summary || "—";
  s.addText(sum, own(d, sum, { x: d.X(MARGIN + 0.4, CONTENT_W - 0.8), y: 2.0, w: CONTENT_W - 0.8, h: 1.0, fontSize: sizeFor(sum, [[90, 20], [160, 16]], 14), bold: true, valign: "middle", fit: "shrink" }));
  label(d, s, L.database.tables, MARGIN, 3.4, CONTENT_W);
  const tables = c.database.tables.length ? c.database.tables : [L.database.none];
  const cols = Math.min(3, tables.length);
  const gap = 0.3;
  const cw = (CONTENT_W - gap * (cols - 1)) / cols;
  tables.slice(0, 6).forEach((name, i) => {
    const x = MARGIN + (i % cols) * (cw + gap);
    const y = 3.8 + Math.floor(i / cols) * 1.4;
    const fill = t.dark ? BRAND.blue : BRAND.navy;
    card(d, s, x, y, cw, 1.15, { fill, line: fill });
    // Table names are technical identifiers: always LTR, Latin font
    s.addText(name, sys(d, { x: d.X(x + 0.3, cw - 0.6), y, w: cw - 0.6, h: 1.15, fontSize: 20, bold: true, valign: "middle", color: BRAND.white, rtlMode: isArabicText(name), fontFace: isArabicText(name) ? d.font : FONT }));
  });
}

async function demoSlide(d: BaseDeck, L: Labels, url: string, n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.demo.kicker, L.demo.title);
  const lw = 7.9;
  card(d, s, MARGIN, 1.85, lw, 1.3, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(d, s, L.demo.live, MARGIN + 0.35, 2.0, lw - 0.7, BRAND.orange);
  s.addText(
    url ? [{ text: url, options: { hyperlink: { url }, color: BRAND.white } }] : [{ text: L.demo.noUrl, options: { color: BRAND.white } }],
    sys(d, { x: d.X(MARGIN + 0.35, lw - 0.7), y: 2.35, w: lw - 0.7, h: 0.6, fontSize: sizeFor(url, [[38, 20], [55, 16]], 13), bold: true, valign: "middle", fit: "shrink", ...(url ? { rtlMode: false, fontFace: FONT, lang: "en-US" } : {}) }),
  );
  const qx = MARGIN + lw + 0.5;
  const qw = W - MARGIN - qx;
  card(d, s, qx, 1.85, qw, 4.75, { fill: BRAND.white, line: t.dark ? BRAND.white : BRAND.sage });
  if (url) {
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 720, errorCorrectionLevel: "M", color: { dark: `#${BRAND.navy}`, light: "#FFFFFF" } });
    const size = Math.min(qw - 0.9, 3.25);
    s.addImage({ data: qr.replace(/^data:/, ""), x: d.X(qx + (qw - size) / 2, size), y: 2.15, w: size, h: size, hyperlink: { url } });
    s.addText(L.demo.scan, sys(d, { x: d.X(qx + 0.2, qw - 0.4), y: 2.25 + size, w: qw - 0.4, h: 0.45, fontSize: 15, bold: true, align: "center", color: BRAND.navy }));
  } else {
    s.addText(L.demo.addUrl, sys(d, { x: d.X(qx + 0.3, qw - 0.6), y: 3.6, w: qw - 0.6, h: 1.2, fontSize: 14, align: "center", valign: "middle", color: BRAND.navy }));
  }
}

function lessonsSlide(d: BaseDeck, L: Labels, c: AbpPresContent, n: number, total: number) {
  const { t } = d;
  const s = contentSlide(d, n, total, L.lessons.kicker, L.lessons.title);
  const items = (c.lessons.length ? c.lessons : ["—"]).slice(0, 4);
  items.forEach((item, i) => {
    const y = 1.95 + i * 1.0;
    s.addText(String(i + 1), sys(d, { x: d.X(MARGIN, 0.6), y, w: 0.6, h: 0.6, fontSize: 18, bold: true, align: "center", valign: "middle", color: t.accentText, fill: { color: t.accent }, rtlMode: false }));
    s.addText(item, own(d, item, { x: d.X(MARGIN + 0.85, CONTENT_W - 0.85), y: y - 0.05, w: CONTENT_W - 0.85, h: 0.7, fontSize: sizeFor(item, [[70, 20], [110, 17]], 15), valign: "middle", fit: "shrink" }));
  });
  s.addText(L.lessons.flow, sys(d, { x: MARGIN, y: 6.22, w: CONTENT_W, h: 0.4, fontSize: 13, bold: true, align: "center", valign: "middle", color: t.dark ? BRAND.orange : t.title, charSpacing: d.rtl ? 0 : 1 }));
}

export async function generateAbpPresentation(c: AbpPresContent, opts: AbpPptxOptions): Promise<Buffer> {
  const m = getMessages(opts.locale);
  const L = m.abp.presentation.slides;
  const d = createBaseDeck(opts.style, opts.locale, {
    author: opts.author || "ABP student",
    title: `${c.title.appName || m.abp.presentation.defaultAppName} — ABP · ${m.courses.abp.subtitle}`,
  });
  const total = 7;
  titleSlide(d, L, c, m.abp.presentation.defaultAppName);
  problemSlide(d, L, c, 2, total);
  solutionSlide(d, L, c, 3, total);
  pagesSlide(d, L, c, opts.designs, 4, total);
  databaseSlide(d, L, c, 5, total);
  await demoSlide(d, L, opts.liveUrl, 6, total);
  lessonsSlide(d, L, c, 7, total);
  return (await d.pptx.write({ outputType: "nodebuffer" })) as Buffer;
}

/** ABP_<App>_<Student>.pptx with unsafe characters removed (Arabic letters are kept). */
export function abpPresentationFilename(appName: string, studentName: string): string {
  const clean = (s: string) =>
    s
      .replace(/[^\p{L}\p{N}]+/gu, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);
  return `${["ABP", clean(appName) || "App", clean(studentName) || "Student"].join("_")}.pptx`;
}
