-- App Studio by CamelCode — database schema (QIIB Advanced + ABP).
-- Idempotent and additive: safe to run again at any time. It never drops tables, never deletes
-- rows and never changes existing QIIB student projects.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Login sessions. id = SHA-256 of the random token stored in the user's httpOnly cookie.
CREATE TABLE IF NOT EXISTS auth_sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_id_idx ON auth_sessions (user_id);

-- QIIB Advanced (Banking Challenge): one project per student. All answers live in project_data (JSONB).
-- Kept exactly as in the first release so existing QIIB work is untouched.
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

-- ---------------------------------------------------------------------------
-- App Studio (multi-course) additions
-- ---------------------------------------------------------------------------

-- Roles and account activation. Existing accounts become active students.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'admin'));
  END IF;
END $$;

-- Which courses a student may open. Removing an enrollment sets active = false (rows are never
-- deleted by the app), so the student's project data in that course is kept.
CREATE TABLE IF NOT EXISTS course_enrollments (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id   TEXT NOT NULL, -- a course id from lib/courses.ts ('qiib', 'abp')
  active      BOOLEAN NOT NULL DEFAULT true,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);
CREATE INDEX IF NOT EXISTS course_enrollments_course_idx ON course_enrollments (course_id) WHERE active;

-- Projects of courses added after QIIB (ABP and future courses): one per student per course.
CREATE TABLE IF NOT EXISTS course_projects (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id         TEXT NOT NULL, -- 'abp' (QIIB stays in student_projects)
  current_session   INTEGER NOT NULL DEFAULT 1,
  current_step      TEXT NOT NULL DEFAULT '',
  project_data      JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_steps   JSONB NOT NULL DEFAULT '{}'::jsonb,
  final_project_url TEXT,
  completed         BOOLEAN NOT NULL DEFAULT false,
  submitted_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

-- ABP approved UI design images (max one current image per page; at most 3 pages per student).
-- Binary data is kept out of project_data; project_data.designs only holds small metadata.
CREATE TABLE IF NOT EXISTS abp_design_images (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  page_id    TEXT NOT NULL,
  mime       TEXT NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp')),
  bytes      BYTEA NOT NULL,
  byte_size  INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 3145728),
  width      INTEGER NOT NULL,
  height     INTEGER NOT NULL,
  sha256     TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, page_id)
);

-- One-time backfill, safe to repeat: student accounts that have NO enrollment rows at all are the
-- accounts created before enrollments existed (all QIIB students) → enroll them in QIIB.
-- Accounts created by the admin dashboard or db:seed always get an enrollment row, and removed
-- enrollments keep their (inactive) row, so this never re-adds anyone to QIIB later.
INSERT INTO course_enrollments (user_id, course_id)
SELECT u.id, 'qiib' FROM users u
WHERE u.role = 'student'
  AND NOT EXISTS (SELECT 1 FROM course_enrollments e WHERE e.user_id = u.id)
ON CONFLICT DO NOTHING;
