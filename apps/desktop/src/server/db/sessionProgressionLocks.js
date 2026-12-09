import crypto from 'crypto';
import { getDb } from './connection.js';

export function getBySession(sessionId) {
  const db = getDb();
  return db.prepare('SELECT * FROM session_progression_locks WHERE session_id = ?').get(sessionId);
}

// Mirrors update_session_progression_locks(): upserts the button-enabled
// flags and weigh-in counters for a session based on its new state.
export function upsertForState(sessionId, newState) {
  const db = getDb();
  const now = new Date().toISOString();

  const totalAthletes = db.prepare('SELECT COUNT(*) AS n FROM athletes WHERE session_id = ?').get(sessionId).n;
  const weighedIn = db
    .prepare('SELECT COUNT(*) AS n FROM athletes WHERE session_id = ? AND weighed_in = 1')
    .get(sessionId).n;

  const weighInEnabled = newState === 'scheduled' ? 1 : 0;
  const startCompetitionEnabled = newState === 'ready_to_start' ? 1 : 0;
  const startSnatchEnabled = ['active', 'snatch_active'].includes(newState) ? 1 : 0;
  const startCleanJerkEnabled = ['snatch_complete', 'clean_jerk_active'].includes(newState) ? 1 : 0;

  const existing = getBySession(sessionId);
  if (existing) {
    db.prepare(
      `UPDATE session_progression_locks SET
        weigh_in_button_enabled = ?, start_competition_button_enabled = ?,
        start_snatch_button_enabled = ?, start_clean_jerk_button_enabled = ?,
        weigh_in_required_athletes = ?, weigh_in_completed_count = ?, updated_at = ?
       WHERE session_id = ?`
    ).run(
      weighInEnabled, startCompetitionEnabled, startSnatchEnabled, startCleanJerkEnabled,
      totalAthletes, weighedIn, now, sessionId
    );
  } else {
    db.prepare(
      `INSERT INTO session_progression_locks
        (id, session_id, weigh_in_button_enabled, start_competition_button_enabled,
         start_snatch_button_enabled, start_clean_jerk_button_enabled,
         weigh_in_required_athletes, weigh_in_completed_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(), sessionId, weighInEnabled, startCompetitionEnabled,
      startSnatchEnabled, startCleanJerkEnabled, totalAthletes, weighedIn, now, now
    );
  }

  return getBySession(sessionId);
}

// Mirrors the extra refresh mark_athlete_weighed_in() does after a weigh-in:
// recount + auto-enable start_competition once everyone's weighed in,
// without touching the other state-driven flags.
export function refreshAfterWeighIn(sessionId) {
  const db = getDb();
  const now = new Date().toISOString();

  const totalAthletes = db.prepare('SELECT COUNT(*) AS n FROM athletes WHERE session_id = ?').get(sessionId).n;
  const weighedIn = db
    .prepare('SELECT COUNT(*) AS n FROM athletes WHERE session_id = ? AND weighed_in = 1')
    .get(sessionId).n;

  const existing = getBySession(sessionId);
  const autoEnableStart = totalAthletes > 0 && totalAthletes === weighedIn;

  if (existing) {
    db.prepare(
      `UPDATE session_progression_locks SET
        weigh_in_required_athletes = ?, weigh_in_completed_count = ?,
        start_competition_button_enabled = CASE WHEN ? THEN 1 ELSE start_competition_button_enabled END,
        updated_at = ?
       WHERE session_id = ?`
    ).run(totalAthletes, weighedIn, autoEnableStart ? 1 : 0, now, sessionId);
  } else {
    db.prepare(
      `INSERT INTO session_progression_locks
        (id, session_id, weigh_in_required_athletes, weigh_in_completed_count,
         start_competition_button_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), sessionId, totalAthletes, weighedIn, autoEnableStart ? 1 : 0, now, now);
  }

  return getBySession(sessionId);
}
