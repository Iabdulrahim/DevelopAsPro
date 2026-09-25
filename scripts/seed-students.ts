/**
 * npm run db:seed [-- path/to/students.json]
 *
 * Inserts or updates student accounts. Existing students keep their projects —
 * only username / password / display name are updated. Nothing is ever deleted.
 *
 * File lookup order: CLI argument → data/students.json → data/students.example.json
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hashPassword } from "../lib/password";
import { connect } from "./env";

type StudentInput = { username: string; password: string; displayName?: string };

function resolveFile(): string {
  const arg = process.argv[2];
  if (arg) return arg;
  const real = join(process.cwd(), "data", "students.json");
  if (existsSync(real)) return real;
  console.warn("⚠ data/students.json not found — using data/students.example.json (development accounts).");
  return join(process.cwd(), "data", "students.example.json");
}

function validate(list: unknown): StudentInput[] {
  if (!Array.isArray(list)) throw new Error("The students file must contain a JSON array.");
  const seen = new Set<string>();
  return list.map((raw, i) => {
    const s = raw as Partial<StudentInput>;
    const username = String(s.username ?? "").trim().toLowerCase();
    const password = String(s.password ?? "");
    if (!/^[a-z0-9._-]{3,40}$/.test(username))
      throw new Error(`Entry ${i + 1}: username must be 3–40 chars of a-z, 0-9, . _ -`);
    if (password.length < 4) throw new Error(`Entry ${i + 1} (${username}): password must be at least 4 characters.`);
    if (seen.has(username)) throw new Error(`Duplicate username: ${username}`);
    seen.add(username);
    return { username, password, displayName: String(s.displayName ?? "").trim() || username };
  });
}

async function main() {
  const file = resolveFile();
  const students = validate(JSON.parse(readFileSync(file, "utf8")));
  const sql = connect();
  try {
    let created = 0;
    let updated = 0;
    for (const s of students) {
      const hash = await hashPassword(s.password);
      const [row] = await sql<{ inserted: boolean }[]>`
        INSERT INTO users (username, password_hash, display_name)
        VALUES (${s.username}, ${hash}, ${s.displayName!})
        ON CONFLICT (username) DO UPDATE
          SET password_hash = EXCLUDED.password_hash, display_name = EXCLUDED.display_name
        RETURNING (xmax = 0) AS inserted`;
      if (row.inserted) created++;
      else updated++;
    }
    console.log(`✔ Seeded from ${file}: ${created} created, ${updated} updated. Student projects untouched.`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("✖ Seeding failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
