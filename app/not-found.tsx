import Image from "next/image";
import Link from "next/link";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      <Image src="/brand/mascot-think.png" alt="" aria-hidden="true" width={423} height={620} className="h-40 w-auto" />
      <h1 className="text-3xl font-black">Page not found</h1>
      <p className="max-w-md text-navy-soft">This page doesn&apos;t exist. Let&apos;s get you back to your course.</p>
      <Link href="/dashboard" className={btn.primary}>
        Back to dashboard
      </Link>
    </main>
  );
}
