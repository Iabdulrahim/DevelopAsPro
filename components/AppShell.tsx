import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/(course)/actions";
import type { User } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { LogoutIcon } from "./icons";
import { LanguageSwitcher } from "./LanguageSwitcher";

/** Navy App Studio header (official CamelCode logo, platform name, role-aware nav, language, logout) + footer. */
export async function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  const { m } = await getI18n();
  const isAdmin = user.role === "admin";
  const navLink = "hidden rounded-control px-2.5 py-2 text-sm font-semibold hover:bg-white/10 sm:inline-block";
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-orange focus:px-4 focus:py-2 focus:font-semibold focus:text-navy"
      >
        {m.common.skipToContent}
      </a>
      <header className="bg-navy text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          {/* The logo keeps its original orientation in both languages (brand rule: never alter the logo). */}
          <Link href="/dashboard" className="flex shrink-0 items-center gap-3 rounded-control" aria-label={m.brand.logoHome}>
            {/* Icon-only logo on small screens, full logo from sm up (Brand Book §1.5) */}
            <Image src="/brand/icon.png" alt="" width={284} height={195} className="h-11 w-auto sm:hidden" priority />
            <Image src="/brand/logo-full.png" alt="" width={1076} height={201} className="hidden h-9 w-auto sm:block" priority />
          </Link>
          <div className="hidden min-w-0 border-s border-white/20 ps-3 md:block">
            <p className="truncate text-base font-black leading-tight">{m.brand.appName}</p>
            <p className="truncate text-xs leading-tight text-white/75">{isAdmin ? `${m.brand.by} · ${m.admin.badge}` : m.brand.by}</p>
          </div>
          <nav aria-label={m.common.mainNav} className="ms-auto flex items-center gap-1 sm:gap-2">
            {isAdmin ? (
              <>
                <Link href="/admin" className={navLink}>
                  {m.admin.nav.overview}
                </Link>
                <Link href="/admin/students" className={navLink}>
                  {m.admin.nav.students}
                </Link>
              </>
            ) : (
              <Link href="/courses" className={navLink}>
                {m.common.myCourses}
              </Link>
            )}
            <span className="hidden max-w-40 truncate px-1 text-sm text-white/80 lg:inline" title={user.displayName}>
              <bdi>{user.displayName}</bdi>
            </span>
            <LanguageSwitcher tone="dark" />
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-control border border-white/25 px-3 py-2 text-sm font-semibold hover:bg-white/10"
              >
                <LogoutIcon className="size-4 rtl:-scale-x-100" />
                <span>{m.common.logout}</span>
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
          <p>{m.brand.footer}</p>
          <Image src="/brand/wordmark.png" alt="CamelCode" width={752} height={195} className="h-6 w-auto" />
        </div>
      </footer>
    </div>
  );
}
