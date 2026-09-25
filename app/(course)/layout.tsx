import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";

/** Every page in this group requires a signed-in student. */
export default async function CourseLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
