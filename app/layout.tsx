import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Official CamelCode fonts (Brand Book §3), shipped from the brand folder.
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

export const metadata: Metadata = {
  title: {
    default: "QIIB AI Banking Challenge Companion",
    template: "%s · QIIB AI Banking Challenge",
  },
  description:
    "CamelCode course companion for the QIIB Coding Club Advanced Level — plan, build, test, launch and present your AI banking project.",
};

export const viewport: Viewport = {
  themeColor: "#0e1f39",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${montserratArabic.variable} ${baloo.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
