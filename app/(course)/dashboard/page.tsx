import { redirect } from "next/navigation";
import { landingPath } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getActiveCourses } from "@/lib/enrollments";

/**
 * /dashboard — the landing page after login (also the logo link).
 * Admin → /admin · one course → that course · several or none → My Courses.
 */
export default async function DashboardPage() {
  const user = await requireUser();
  const courses = user.role === "admin" ? [] : await getActiveCourses(user.id);
  redirect(landingPath(user, courses));
}
