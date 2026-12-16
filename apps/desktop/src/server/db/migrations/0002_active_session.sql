-- Tracks which session the venue-display/scoreboard screens currently
-- follow, matching the web app's singleton-competition model.
ALTER TABLE competitions ADD COLUMN active_session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL;
