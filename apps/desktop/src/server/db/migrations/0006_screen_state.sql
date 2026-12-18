-- Venue-display screen state (default screen / athlete intro / break timer),
-- toggled from the Technical Panel and read by the readOnly venue-display
-- window on a second screen/projector. The frontend (SessionSheet.jsx) has
-- shipped against these column names for a while; this is the backend
-- catching up so the existing toggle buttons actually persist and broadcast.
ALTER TABLE sessions ADD COLUMN default_screen_active INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN default_screen_target TEXT NOT NULL DEFAULT 'both';
ALTER TABLE sessions ADD COLUMN default_screen_variant TEXT NOT NULL DEFAULT 'logo';
ALTER TABLE sessions ADD COLUMN athlete_intro_active INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN interval_timer_active INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN interval_timer_started_at TEXT;
ALTER TABLE sessions ADD COLUMN interval_timer_duration_seconds INTEGER;
ALTER TABLE sessions ADD COLUMN interval_timer_target TEXT NOT NULL DEFAULT 'both';
