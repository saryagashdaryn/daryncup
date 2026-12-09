CREATE TABLE IF NOT EXISTS registrations (
 id TEXT PRIMARY KEY NOT NULL,
 season TEXT NOT NULL,
 name TEXT NOT NULL,
 name_key TEXT NOT NULL,
 grade INTEGER NOT NULL CHECK (grade IN (7,8,9,10)),
 class_suffix TEXT NOT NULL DEFAULT '',
 team TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL,
 UNIQUE (season, name_key, grade, class_suffix)
);
CREATE TABLE IF NOT EXISTS registration_attempts (
 bucket TEXT PRIMARY KEY NOT NULL,
 attempts INTEGER NOT NULL,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS registration_attempts_expiry ON registration_attempts(expires);
