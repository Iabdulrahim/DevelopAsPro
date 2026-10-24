import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getCurrentUser } from "@/lib/auth";
import { COURSE_IDS } from "@/lib/courses";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.meta.login };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await connection();
  const params = await searchParams;
  const { m, locale } = await getI18n();
  let signedIn = false;
  try {
    signedIn = Boolean(await getCurrentUser());
  } catch (err) {
    console.error("[login] session check failed", err);
  }
  if (signedIn) redirect("/dashboard");

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="bg-gradient-navy relative flex flex-col overflow-hidden px-6 py-8 text-white sm:px-10 lg:py-12">
        <div className="flex items-start justify-between gap-4">
          <Image src="/brand/logo-full.png" alt="CamelCode" width={1076} height={201} className="h-10 w-auto sm:h-12" priority />
          <LanguageSwitcher tone="dark" />
        </div>
        <div className="relative z-10 mt-10 max-w-xl lg:mt-auto">
          <p className={`text-sm font-bold text-orange ${locale === "en" ? "uppercase tracking-[0.18em]" : ""}`}>{m.brand.by}</p>
          <h1 className="mt-3 text-4xl leading-tight font-black sm:text-5xl lg:text-6xl">{m.brand.appName}</h1>
          <p className="mt-5 max-w-md text-white/80">{m.login.tagline}</p>
          <ol className="mt-6 flex flex-wrap gap-2" aria-label={m.platform.flowLabel}>
            {m.platform.flow.map((f, i) => (
              <li key={f} className="flex items-center gap-2 text-sm font-semibold">
                <span className="rounded-full border border-white/25 px-3 py-1">{f}</span>
                {i < m.platform.flow.length - 1 && (
                  <span aria-hidden="true" className="text-orange">
                    {locale === "ar" ? "‹" : "›"}
                  </span>
                )}
              </li>
            ))}
          </ol>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm" aria-label={m.common.myCourses}>
            {COURSE_IDS.map((id) => (
              <li key={id} className="rounded-control bg-white/10 px-3 py-1.5">
                <span className="font-bold">{m.courses[id].name}</span> <span className="text-white/75">· {m.courses[id].subtitle}</span>
              </li>
            ))}
          </ul>
        </div>
        <Image
          src="/brand/mascot-wave.png"
          alt=""
          aria-hidden="true"
          width={520}
          height={450}
          className="pointer-events-none mt-8 h-40 w-auto self-end sm:h-52 lg:absolute lg:end-6 lg:top-28 lg:mt-0 lg:h-60"
          priority
        />
      </section>

      <section className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">{m.login.welcomeBack}</h2>
          <p className="mt-1 mb-6 text-navy-soft">{m.login.intro}</p>
          <div className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
            <LoginForm expired={params.expired === "1"} />
          </div>
          <p className="mt-4 text-sm text-navy-soft">{m.login.noAccount}</p>
        </div>
      </section>
    </main>
  );
}
