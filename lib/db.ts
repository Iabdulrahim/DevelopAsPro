import "server-only";
import postgres from "postgres";

/**
 * Single shared PostgreSQL client (Neon in production).
 * Uses DATABASE_URL from the environment. All queries are parameterised tagged templates.
 */

export class DatabaseConfigError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Add it to .env.local (local) or the Vercel project settings.");
    this.name = "DatabaseConfigError";
  }
}

/** Neon connection strings may include `channel_binding`, which postgres.js would forward as a server setting. */
export function normaliseDatabaseUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.searchParams.delete("channel_binding");
    return url.toString();
  } catch {
    return raw;
  }
}

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { __qiibSql?: Sql };

function createClient(): Sql {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new DatabaseConfigError();
  return postgres(normaliseDatabaseUrl(raw), {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    // Neon's pooled (PgBouncer) endpoint does not support named prepared statements.
    prepare: false,
  });
}

/** Lazily created so builds and pages without DB access never need DATABASE_URL. */
export function db(): Sql {
  if (!globalForDb.__qiibSql) globalForDb.__qiibSql = createClient();
  return globalForDb.__qiibSql;
}
