import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "./access";
import { db } from "./db";
import { verifyPassword } from "./password";

/**
 * Simple cookie sessions: the browser holds a random token (httpOnly cookie);
 * the database holds only its SHA-256 hash in auth_sessions.
 * Students and admins use the same login; `role` decides what they may open.
 */

export const SESSION_COOKIE = "qiib_session"; // unchanged name so existing sessions stay valid
const SESSION_DAYS = 30;

export type User = { id: number; username: string; displayName: string; role: Role };

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Error codes are translated by the caller (messages → login.errors). */
export type LoginResult = { ok: true; role: Role } | { ok: false; error: "missing" | "invalid" | "inactive" };

export async function login(usernameRaw: string, password: string): Promise<LoginResult> {
  const username = usernameRaw.trim().toLowerCase();
  if (!username || !password) return { ok: false, error: "missing" };

  const sql = db();
  const [user] = await sql<{ id: number; password_hash: string; role: Role; active: boolean }[]>`
    SELECT id, password_hash, role, active FROM users WHERE username = ${username}`;
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return { ok: false, error: "invalid" };
  }
  // Only revealed after a correct password, so it never tells strangers which usernames exist.
  if (!user.active) return { ok: false, error: "inactive" };

  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql`INSERT INTO auth_sessions (id, user_id, expires_at) VALUES (${hashToken(token)}, ${user.id}, ${expires})`;
  // Opportunistic cleanup of this user's expired sessions.
  await sql`DELETE FROM auth_sessions WHERE user_id = ${user.id} AND expires_at < now()`;

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
  return { ok: true, role: user.role };
}

/** The signed-in (active) user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db()<{ id: number; username: string; display_name: string; role: Role }[]>`
    SELECT u.id, u.username, u.display_name, u.role
    FROM auth_sessions s JOIN users u ON u.id = s.user_id
    WHERE s.id = ${hashToken(token)} AND s.expires_at > now() AND u.active`;
  return row ? { id: row.id, username: row.username, displayName: row.display_name, role: row.role } : null;
});

/** For pages: returns the user or redirects to /login (with a "session expired" hint when a stale cookie exists). */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (user) return user;
  const hadCookie = (await cookies()).has(SESSION_COOKIE);
  redirect(hadCookie ? "/login?expired=1" : "/login");
}

/** For admin pages: non-admins are sent to their own dashboard. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

/** For admin server actions / route handlers: the admin, or null (never redirects). */
export async function getAdminUser(): Promise<User | null> {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await db()`DELETE FROM auth_sessions WHERE id = ${hashToken(token)}`;
    } catch (err) {
      console.error("[auth] failed to delete session row", err);
    }
  }
  store.delete(SESSION_COOKIE);
}
