import Image from "next/image";
import Link from "next/link";
import { btn } from "@/components/ui";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { m } = await getI18n();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      <Image src="/brand/mascot-think.png" alt="" aria-hidden="true" width={423} height={620} className="h-40 w-auto" />
      <h1 className="text-3xl font-black">{m.notFound.title}</h1>
      <p className="max-w-md text-navy-soft">{m.notFound.text}</p>
      <Link href="/dashboard" className={btn.primary}>
        {m.common.backToDashboard}
      </Link>
    </main>
  );
}
