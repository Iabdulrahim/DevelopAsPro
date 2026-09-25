import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/(course)/actions";
import type { User } from "@/lib/auth";
import { LogoutIcon } from "./icons";

/** Navy header with the official CamelCode logo, course title, student name and logout. */
export function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-orange focus:px-4 focus:py-2 focus:font-semibold focus:text-navy">
        Skip to content
      </a>
      <header className="bg-navy text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-3 rounded-control" aria-label="CamelCode — go to dashboard">
            {/* Icon-only logo on small screens, full logo from sm up (Brand Book §1.5) */}
            <Image src="/brand/icon.png" alt="" width={284} height={195} className="h-11 w-auto sm:hidden" priority />
            <Image src="/brand/logo-full.png" alt="" width={1076} height={201} className="hidden h-9 w-auto sm:block" priority />
          </Link>
          <div className="hidden min-w-0 border-l border-white/20 pl-3 lg:block">
            <p className="truncate text-sm font-bold leading-tight">QIIB AI Banking Challenge</p>
            <p className="font-arabic truncate text-xs leading-tight text-white/75" lang="ar" dir="rtl">
              نادي الدولي الإسلامي للبرمجة – المستوى المتقدم
            </p>
          </div>
          <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-3">
            <Link href="/dashboard" className="rounded-control px-2.5 py-2 text-sm font-semibold hover:bg-white/10">
              Dashboard
            </Link>
            <span className="hidden max-w-40 truncate text-sm text-white/80 md:inline" title={user.displayName}>
              {user.displayName}
            </span>
            <form action={logoutAction}>
              <button type="submit" className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-control border border-white/25 px-3 py-2 text-sm font-semibold hover:bg-white/10">
                <LogoutIcon className="size-4" />
                <span>Log out</span>
              </button>
            </form>
          </nav>
        </div>
        <div className="bg-gradient-orange h-1" aria-hidden="true" />
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-navy-soft sm:px-6">
          <p>CamelCode × QIIB Coding Club · Advanced Level · AI Banking Challenge</p>
          <Image src="/brand/wordmark.png" alt="CamelCode" width={752} height={195} className="h-6 w-auto" />
        </div>
      </footer>
    </div>
  );
}
