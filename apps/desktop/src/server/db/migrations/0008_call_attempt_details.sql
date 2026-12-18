-- The call-to-platform clock needs to know WHAT the called athlete is
-- attempting (lift type, attempt number, weight) to render the broadcast
-- "current lifter" screen - current_call_athlete_id alone only says WHO.
ALTER TABLE sessions ADD COLUMN current_call_lift_type TEXT;
ALTER TABLE sessions ADD COLUMN current_call_attempt_number INTEGER;
ALTER TABLE sessions ADD COLUMN current_call_weight INTEGER;
