import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { I18nProvider } from "@/components/I18nProvider";
import { dirFor } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import "./globals.css";

// Official CamelCode fonts (Brand Book §3), shipped from the brand folder.
// Roboto = English, Montserrat-Arabic = Arabic (also covers Latin), Baloo Bhaijaan 2 = display numerals.
const roboto = localFont({
  variable: "--font-roboto",
  display: "swap",
  src: [
    { path: "./fonts/Roboto-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Roboto-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Roboto-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Roboto-Black.ttf", weight: "900", style: "normal" },
  ],
});

const montserratArabic = localFont({
  variable: "--font-montserrat-arabic",
  display: "swap",
  src: [
    { path: "./fonts/Montserrat-Arabic-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Montserrat-Arabic-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/Montserrat-Arabic-Bold.ttf", weight: "700", style: "normal" },
  ],
});

const baloo = localFont({
  variable: "--font-baloo",
  display: "swap",
  src: [
    { path: "./fonts/BalooBhaijaan2-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/BalooBhaijaan2-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
});

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return {
    title: { default: m.meta.appTitle, template: m.meta.titleTemplate },
    description: m.meta.description,
  };
}

export const viewport: Viewport = {
  themeColor: "#0e1f39",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={`${roboto.variable} ${montserratArabic.variable} ${baloo.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
