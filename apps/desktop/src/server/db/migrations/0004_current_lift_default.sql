-- The original Postgres schema defaults current_lift to 'snatch' (schema.sql,
-- column `current_lift lift_type DEFAULT 'snatch'`); 0001_init.sql omitted
-- that default, leaving it NULL until a session is actually started, which
-- crashes the admin-panel UI (Sessions.jsx calls .replace() on it
-- unconditionally). Backfill existing rows; new rows get the default via the
-- application layer in db/sessions.js since SQLite can't ALTER a column's
-- DEFAULT after creation.
UPDATE sessions SET current_lift = 'snatch' WHERE current_lift IS NULL;
