/**
 * npm run db:init
 * Creates (or upgrades) the tables. Safe to run repeatedly — never drops data.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { connect } from "./env";

async function main() {
  const sql = connect();
  try {
    const schema = readFileSync(join(process.cwd(), "scripts", "schema.sql"), "utf8");
    await sql.unsafe(schema);
    const [{ count }] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM users`;
    console.log(`✔ Database ready. ${count} user account(s) currently exist.`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("✖ Database initialisation failed:", err);
  process.exit(1);
});
