import { AppShell } from "@/components/AppShell";
import { requireAdmin } from "@/lib/auth";

/** Every admin page requires a signed-in admin (students are redirected to their dashboard). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <AppShell user={user}>{children}</AppShell>;
}
