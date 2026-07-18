-- FarmMate backend schema.
-- IDs are generated in application code (crypto.randomUUID()) rather
-- than via a Postgres extension, so this schema needs no extensions
-- enabled and runs unmodified on any plain Postgres instance.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farm_records (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL,             -- e.g. "Crop", "Livestock"
  quantity      NUMERIC NOT NULL,
  unit          TEXT NOT NULL,             -- e.g. "acres", "birds"
  notes         TEXT NOT NULL DEFAULT '',
  date_recorded TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_farm_records_user_id ON farm_records(user_id);

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('weather', 'tip', 'system')),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  time       TIMESTAMPTZ NOT NULL DEFAULT now(),
  read       BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
