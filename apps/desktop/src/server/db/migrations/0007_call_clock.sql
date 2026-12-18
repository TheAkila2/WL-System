-- "Called to platform" clock - who's currently called, when, and whether the
-- technical official has frozen (stopped) the countdown. Read by both the
-- Technical Panel's own header badge and (via athlete lookup) the frontend's
-- call-clock state; the frontend has called these columns for a while.
ALTER TABLE sessions ADD COLUMN current_call_athlete_id TEXT REFERENCES athletes(id) ON DELETE SET NULL;
ALTER TABLE sessions ADD COLUMN current_call_at TEXT;
ALTER TABLE sessions ADD COLUMN current_call_duration_seconds INTEGER;
ALTER TABLE sessions ADD COLUMN current_call_frozen_remaining INTEGER;
