-- WL System Desktop - initial schema.
-- Cleaned port of the WL-System Postgres/Supabase schema: canonical columns
-- only (duplicate opener/edit-count/total columns collapsed), FKs fixed to
-- point at wl_users (not the nonexistent "users" table), jury-override
-- columns and website-linkage columns omitted (out of v1 scope).

CREATE TABLE IF NOT EXISTS wl_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'technical', 'referee', 'viewer', 'user')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS competitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  date TEXT,
  end_date TEXT,
  location TEXT,
  venue TEXT,
  organizer TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
  is_published INTEGER NOT NULL DEFAULT 0,
  weight_categories TEXT,
  cover_image TEXT,
  image_url TEXT,
  entry_fee REAL,
  max_participants INTEGER,
  current_participants INTEGER DEFAULT 0,
  competition_rules TEXT,
  sanctioning_body TEXT,
  competition_level TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT,
  city TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  logo_url TEXT,
  manager_name TEXT,
  manager_phone TEXT,
  age_category TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(name, country)
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  session_number INTEGER,
  weight_category TEXT,
  weight_classes TEXT,
  active_weight_class TEXT,
  gender TEXT CHECK (gender IN ('male', 'female')),
  start_time TEXT,
  end_time TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in-progress', 'completed', 'cancelled')),
  current_lift TEXT CHECK (current_lift IN ('snatch', 'clean_and_jerk')),
  weigh_in_start TEXT,
  weigh_in_end TEXT,
  -- session state machine
  state TEXT NOT NULL DEFAULT 'scheduled' CHECK (state IN (
    'scheduled', 'postponed', 'weighing', 'ready_to_start', 'active',
    'snatch_active', 'snatch_complete', 'clean_jerk_active', 'complete'
  )),
  current_phase TEXT CHECK (current_phase IN ('snatch', 'clean_jerk')),
  weigh_in_completed_at TEXT,
  snatch_started_at TEXT,
  snatch_completed_at TEXT,
  clean_jerk_started_at TEXT,
  clean_jerk_completed_at TEXT,
  locked_phase TEXT CHECK (locked_phase IN ('snatch', 'clean_jerk')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS athletes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT,
  birth_date TEXT,
  gender TEXT CHECK (gender IN ('male', 'female')),
  weight_category TEXT,
  body_weight REAL,
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  coach_name TEXT,
  start_number INTEGER,
  lot_number INTEGER,
  session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
  -- scoring
  opening_snatch INTEGER,
  opening_clean_jerk INTEGER,
  best_snatch INTEGER NOT NULL DEFAULT 0,
  best_clean_and_jerk INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  sinclair_total REAL NOT NULL DEFAULT 0,
  rank INTEGER,
  medal TEXT CHECK (medal IN ('gold', 'silver', 'bronze') OR medal IS NULL),
  medal_manual_override INTEGER NOT NULL DEFAULT 0,
  total_completed_at TEXT,
  -- weigh-in
  body_weight_kg REAL,
  weigh_in_date TEXT,
  weighed_in INTEGER NOT NULL DEFAULT 0,
  start_weight_kg REAL,
  weigh_in_completed_at TEXT,
  is_dq INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  athlete_id TEXT NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  lift_type TEXT NOT NULL CHECK (lift_type IN ('snatch', 'clean_and_jerk')),
  attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  weight INTEGER NOT NULL CHECK (weight > 0),
  result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pending', 'good', 'no-lift')),
  referee_left TEXT CHECK (referee_left IN ('good', 'no-lift')),
  referee_center TEXT CHECK (referee_center IN ('good', 'no-lift')),
  referee_right TEXT CHECK (referee_right IN ('good', 'no-lift')),
  edit_count INTEGER NOT NULL DEFAULT 0,
  weight_changed INTEGER NOT NULL DEFAULT 0,
  timestamp TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(athlete_id, lift_type, attempt_number)
);

CREATE TABLE IF NOT EXISTS weight_change_requests (
  id TEXT PRIMARY KEY,
  athlete_id TEXT NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  lift_type TEXT NOT NULL CHECK (lift_type IN ('snatch', 'clean_jerk')),
  attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  old_weight INTEGER NOT NULL CHECK (old_weight > 0),
  new_weight INTEGER NOT NULL CHECK (new_weight > old_weight),
  requested_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  requested_by TEXT REFERENCES wl_users(id) ON DELETE SET NULL,
  approved INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (new_weight - old_weight >= 1)
);

CREATE TABLE IF NOT EXISTS session_progression_locks (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
  weigh_in_button_enabled INTEGER NOT NULL DEFAULT 1,
  start_competition_button_enabled INTEGER NOT NULL DEFAULT 0,
  start_snatch_button_enabled INTEGER NOT NULL DEFAULT 0,
  start_clean_jerk_button_enabled INTEGER NOT NULL DEFAULT 0,
  weigh_in_required_athletes INTEGER NOT NULL DEFAULT 0,
  weigh_in_completed_count INTEGER NOT NULL DEFAULT 0,
  snatch_total_lifters INTEGER NOT NULL DEFAULT 0,
  snatch_completed_lifters INTEGER NOT NULL DEFAULT 0,
  clean_jerk_total_lifters INTEGER NOT NULL DEFAULT 0,
  clean_jerk_completed_lifters INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS session_state_history (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  from_state TEXT NOT NULL,
  to_state TEXT NOT NULL,
  changed_by TEXT REFERENCES wl_users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_competition ON sessions(competition_id);
CREATE INDEX IF NOT EXISTS idx_sessions_state ON sessions(state);
CREATE INDEX IF NOT EXISTS idx_athletes_session ON athletes(session_id);
CREATE INDEX IF NOT EXISTS idx_athletes_team ON athletes(team_id);
CREATE INDEX IF NOT EXISTS idx_athletes_weighed_in ON athletes(weighed_in);
CREATE INDEX IF NOT EXISTS idx_attempts_athlete ON attempts(athlete_id);
CREATE INDEX IF NOT EXISTS idx_attempts_session ON attempts(session_id);
CREATE INDEX IF NOT EXISTS idx_weight_change_requests_session ON weight_change_requests(session_id);
CREATE INDEX IF NOT EXISTS idx_session_state_history_session ON session_state_history(session_id, created_at DESC);
