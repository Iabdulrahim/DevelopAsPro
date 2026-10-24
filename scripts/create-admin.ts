/**
 * npm run db:admin                       — creates the App Studio admin account if it does not exist.
 * npm run db:admin -- --reset-password   — explicitly sets a NEW password for an EXISTING admin.
 *
 * Credentials are read from temporary environment variables — never from source code:
 *   ADMIN_USERNAME      (optional, default "admin")
 *   ADMIN_PASSWORD      (required, at least 8 characters; stored only as a scrypt hash)
 *   ADMIN_DISPLAY_NAME  (optional, default "Administrator")
 *
 * Idempotent: running it again never changes an existing admin's password (unless --reset-password
 * is passed) and never touches student accounts. The password is never printed.
 * Run `npm run db:init` first (the users.role column must exist).
 */
import { hashPassword } from "../lib/password";
import { connect, loadEnv } from "./env";

async function main() {
  loadEnv();
  const username = (process.env.ADMIN_USERNAME ?? "admin").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const displayName = (process.env.ADMIN_DISPLAY_NAME ?? "Administrator").trim() || "Administrator";
  const reset = process.argv.includes("--reset-password");

  if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new Error("ADMIN_USERNAME must be 3–40 characters of a-z, 0-9, . _ -");
  if (password.length < 8) throw new Error("Set ADMIN_PASSWORD (at least 8 characters) in the environment for this command only.");

  const sql = connect();
  try {
    const [hasRole] = await sql<{ ok: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'role') AS ok`;
    if (!hasRole.ok) throw new Error("The database is not upgraded yet. Run `npm run db:init` first.");

    const [existing] = await sql<{ id: number; role: string }[]>`SELECT id, role FROM users WHERE username = ${username}`;
    if (!existing) {
      const hash = await hashPassword(password);
      await sql`INSERT INTO users (username, password_hash, display_name, role, active) VALUES (${username}, ${hash}, ${displayName}, 'admin', true)`;
      console.log(`✔ Admin account "${username}" created. Log in at /login — you will be taken to /admin.`);
      return;
    }
    if (existing.role !== "admin") {
      throw new Error(`"${username}" already exists as a STUDENT account. Choose another ADMIN_USERNAME (student accounts are never converted).`);
    }
    if (!reset) {
      console.log(`✔ Admin account "${username}" already exists — password NOT changed (use --reset-password to set a new one).`);
      return;
    }
    const hash = await hashPassword(password);
    await sql.begin(async (tx) => {
      await tx`UPDATE users SET password_hash = ${hash}, active = true WHERE id = ${existing.id}`;
      await tx`DELETE FROM auth_sessions WHERE user_id = ${existing.id}`;
    });
    console.log(`✔ Password of admin "${username}" reset. Existing admin sessions were signed out.`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("✖ Admin provisioning failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
