/**
 * npm run db:seed [-- path/to/students.json]
 *
 * Inserts or updates student accounts and enrols them in their courses. Existing students keep
 * their projects — only password / display name are updated, and enrollments are (re)activated.
 * Nothing is ever deleted, and admin accounts are never changed by this script.
 *
 * Each entry may list "courses": ["qiib"], ["abp"] or ["qiib", "abp"] (default: ["qiib"], the
 * original course, so older student files keep working).
 * The admin dashboard (/admin → course → Add Students) does the same without a file.
 *
 * File lookup order: CLI argument → data/students.json → data/students.example.json
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hashPassword } from "../lib/password";
import { connect } from "./env";

const COURSES = ["qiib", "abp"] as const;
type StudentInput = { username: string; password: string; displayName?: string; courses?: string[] };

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
    const courses = s.courses === undefined ? ["qiib"] : s.courses;
    if (!Array.isArray(courses) || !courses.length || courses.some((c) => !(COURSES as readonly string[]).includes(c)))
      throw new Error(`Entry ${i + 1} (${username}): "courses" must list one or more of ${COURSES.join(", ")}.`);
    return { username, password, displayName: String(s.displayName ?? "").trim() || username, courses: [...new Set(courses)] };
  });
}

async function main() {
  const file = resolveFile();
  const students = validate(JSON.parse(readFileSync(file, "utf8")));
  const sql = connect();
  try {
    let created = 0;
    let updated = 0;
    let skipped = 0;
    for (const s of students) {
      const hash = await hashPassword(s.password);
      const [row] = await sql<{ id: number; inserted: boolean }[]>`
        INSERT INTO users (username, password_hash, display_name, role)
        VALUES (${s.username}, ${hash}, ${s.displayName!}, 'student')
        ON CONFLICT (username) DO UPDATE
          SET password_hash = EXCLUDED.password_hash, display_name = EXCLUDED.display_name
          WHERE users.role = 'student'
        RETURNING id, (xmax = 0) AS inserted`;
      if (!row) {
        skipped++;
        console.warn(`⚠ Skipped "${s.username}": it is an admin account.`);
        continue;
      }
      for (const course of s.courses!)
        await sql`
          INSERT INTO course_enrollments (user_id, course_id) VALUES (${row.id}, ${course})
          ON CONFLICT (user_id, course_id) DO UPDATE SET active = true, updated_at = now()`;
      if (row.inserted) created++;
      else updated++;
    }
    console.log(`✔ Seeded from ${file}: ${created} created, ${updated} updated${skipped ? `, ${skipped} skipped` : ""}. Student projects untouched.`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("✖ Seeding failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
