-- QIIB AI Banking Challenge Companion — database schema.
-- Idempotent: safe to run again at any time. It never drops tables or deletes student work.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Login sessions. id = SHA-256 of the random token stored in the student's httpOnly cookie.
CREATE TABLE IF NOT EXISTS auth_sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_id_idx ON auth_sessions (user_id);

-- One Banking Challenge project per student. All answers live in project_data (JSONB).
CREATE TABLE IF NOT EXISTS student_projects (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  current_session   INTEGER NOT NULL DEFAULT 1,
  current_step      TEXT NOT NULL DEFAULT '',
  project_data      JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_steps   JSONB NOT NULL DEFAULT '{}'::jsonb,
  final_project_url TEXT,
  completed         BOOLEAN NOT NULL DEFAULT false,
  submitted_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Columns added after the first release go here as ADD COLUMN IF NOT EXISTS.
ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;
