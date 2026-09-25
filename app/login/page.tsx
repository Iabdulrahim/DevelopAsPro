import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

const FLOW = ["Think", "Define", "Ask AI", "Decide", "Build", "Test", "Improve", "Present"];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await connection();
  const params = await searchParams;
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
        <Image src="/brand/logo-full.png" alt="CamelCode" width={1076} height={201} className="h-10 w-auto self-start sm:h-12" priority />
        <div className="relative z-10 mt-10 max-w-xl lg:mt-auto">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange">QIIB Coding Club · Advanced Level</p>
          <h1 className="mt-3 text-3xl leading-tight font-black sm:text-4xl lg:text-5xl">AI Banking Challenge Companion</h1>
          <p className="font-arabic mt-3 text-lg text-white/85 sm:text-xl" lang="ar" dir="rtl">
            نادي الدولي الإسلامي للبرمجة – المستوى المتقدم
          </p>
          <p className="mt-5 max-w-md text-white/80">
            Your guide from a banking problem to a live full-stack app and a final presentation — in four sessions.
          </p>
          <ol className="mt-6 flex flex-wrap gap-2" aria-label="Learning flow">
            {FLOW.map((f, i) => (
              <li key={f} className="flex items-center gap-2 text-sm font-semibold">
                <span className="rounded-full border border-white/25 px-3 py-1">{f}</span>
                {i < FLOW.length - 1 && <span aria-hidden="true" className="text-orange">›</span>}
              </li>
            ))}
          </ol>
        </div>
        <Image
          src="/brand/mascot-wave.png"
          alt=""
          aria-hidden="true"
          width={520}
          height={450}
          className="pointer-events-none mt-8 h-40 w-auto self-end sm:h-52 lg:absolute lg:right-6 lg:top-24 lg:mt-0 lg:h-60"
          priority
        />
      </section>

      <section className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">Welcome back</h2>
          <p className="mt-1 mb-6 text-navy-soft">Log in with the username and password from your instructor.</p>
          <div className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
            <LoginForm expired={params.expired === "1"} />
          </div>
          <p className="mt-4 text-sm text-navy-soft">
            Don&apos;t have an account or forgot your password? Ask your instructor — accounts are provided for the course.
          </p>
        </div>
      </section>
    </main>
  );
}
