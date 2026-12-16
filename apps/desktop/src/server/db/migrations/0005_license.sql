-- Caches the signed license payload from the LiftSync licensing API so the
-- app can verify its own licensing status fully offline. Single row (id
-- always 1) - there is only ever one active license per installation.
CREATE TABLE IF NOT EXISTS license (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  email TEXT NOT NULL,
  name TEXT,
  google_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  signature TEXT NOT NULL,
  last_seen_local_time TEXT NOT NULL,
  last_verified_online_at TEXT
);
