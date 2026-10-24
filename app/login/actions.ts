"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { DatabaseConfigError } from "@/lib/db";
import { getI18n } from "@/lib/i18n/server";

export type LoginState = { error: string | null; username: string };

/** One login page for students and admins. Admins land on /admin; students on /dashboard (their course). */
export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { m } = await getI18n();
  const username = String(formData.get("username") ?? "").slice(0, 80);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  let destination: string | null = null;
  try {
    const result = await login(username, password);
    if (!result.ok) return { error: m.login.errors[result.error], username };
    destination = result.role === "admin" ? "/admin" : "/dashboard";
  } catch (err) {
    console.error("[login] failed", err);
    return { error: err instanceof DatabaseConfigError ? m.login.errors.dbConfig : m.login.errors.dbDown, username };
  }
  redirect(destination);
}
