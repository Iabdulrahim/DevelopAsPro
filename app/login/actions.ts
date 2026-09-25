"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { DatabaseConfigError } from "@/lib/db";

export type LoginState = { error: string | null; username: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").slice(0, 80);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  let ok = false;
  try {
    const result = await login(username, password);
    if (!result.ok) return { error: result.error, username };
    ok = true;
  } catch (err) {
    console.error("[login] failed", err);
    const error =
      err instanceof DatabaseConfigError
        ? "The course database is not configured yet. Please tell your instructor."
        : "We can't reach the course database right now. Please try again in a moment or tell your instructor.";
    return { error, username };
  }
  if (ok) redirect("/dashboard");
  return { error: null, username };
}
