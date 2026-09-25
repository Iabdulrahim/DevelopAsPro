/**
 * Shared helpers for the CLI scripts (db:init, db:seed).
 * Loads .env.local / .env if present, so `DATABASE_URL` can live there.
 * A DATABASE_URL passed on the command line always wins.
 */
import postgres from "postgres";

export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(file);
    } catch {
      // file not present — fine
    }
  }
}

export function connect() {
  loadEnv();
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    console.error(
      "\n✖ DATABASE_URL is not set.\n" +
        "  Put it in .env.local, or run e.g.:\n" +
        '  DATABASE_URL="postgresql://user:pass@host/db?sslmode=require" npm run db:init\n',
    );
    process.exit(1);
  }
  const url = new URL(raw);
  url.searchParams.delete("channel_binding");
  console.log(`→ Using database ${url.hostname}${url.pathname}`);
  return postgres(url.toString(), { max: 1, prepare: false, onnotice: () => {} });
}
