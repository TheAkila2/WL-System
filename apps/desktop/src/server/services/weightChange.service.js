import { getDb } from '../db/connection.js';
import * as weightChangeRequestsRepo from '../db/weightChangeRequests.js';

// IWF weight-change rules: no decreases, minimum 1kg increase, max 2
// approved changes per lift type. No approval-workflow UI is built in v1
// (deferred, per plan) - requests auto-approve exactly like the web app's
// current behavior ("Auto-approve for now").
function validateWeightChange(athleteId, liftType, oldWeight, newWeight) {
  if (newWeight <= oldWeight) {
    throw new Error('New weight must be higher than current weight (IWF rule: no decreases allowed)');
  }
  if (newWeight - oldWeight < 1) {
    throw new Error('Weight increase must be at least 1kg (IWF rule)');
  }

  const db = getDb();
  const count = db
    .prepare(`SELECT COUNT(*) AS n FROM weight_change_requests WHERE athlete_id = ? AND lift_type = ? AND approved = 1`)
    .get(athleteId, liftType).n;
  if (count >= 2) {
    throw new Error('Maximum 2 weight changes allowed per lift type (IWF rule)');
  }
}

export function requestWeightChange({ athleteId, sessionId, liftType, attemptNumber, oldWeight, newWeight, requestedBy, notes = null }) {
  validateWeightChange(athleteId, liftType, oldWeight, newWeight);
  return weightChangeRequestsRepo.create({
    athleteId,
    sessionId,
    liftType,
    attemptNumber,
    oldWeight,
    newWeight,
    requestedBy,
    notes,
  });
}

// Most recent approved weight change for the lift, falling back to the
// athlete's declared opening weight if none exists yet.
export function getCurrentEffectiveWeight(athleteId, liftType) {
  const db = getDb();
  const change = db
    .prepare(
      `SELECT new_weight FROM weight_change_requests
       WHERE athlete_id = ? AND lift_type = ? AND approved = 1
       ORDER BY requested_at DESC LIMIT 1`
    )
    .get(athleteId, liftType);
  if (change) return change.new_weight;

  const column = liftType === 'snatch' ? 'opening_snatch' : 'opening_clean_jerk';
  const athlete = db.prepare(`SELECT ${column} AS weight FROM athletes WHERE id = ?`).get(athleteId);
  return athlete ? athlete.weight : null;
}

function attachAthlete(db, change) {
  const athlete = db.prepare('SELECT id, name, start_number, team_id FROM athletes WHERE id = ?').get(change.athlete_id);
  const team = athlete?.team_id ? db.prepare('SELECT name, logo_url FROM teams WHERE id = ?').get(athlete.team_id) : null;
  return { ...change, athlete: athlete ? { ...athlete, team } : null };
}

export function getWeightChanges(sessionId, liftType = null) {
  const db = getDb();
  const rows = liftType
    ? db.prepare('SELECT * FROM weight_change_requests WHERE session_id = ? AND lift_type = ? ORDER BY requested_at DESC').all(sessionId, liftType)
    : db.prepare('SELECT * FROM weight_change_requests WHERE session_id = ? ORDER BY requested_at DESC').all(sessionId);
  return rows.map((r) => attachAthlete(db, r));
}

export function getAthleteWeightChanges(athleteId, liftType = null) {
  const db = getDb();
  return liftType
    ? db.prepare('SELECT * FROM weight_change_requests WHERE athlete_id = ? AND lift_type = ? ORDER BY requested_at DESC').all(athleteId, liftType)
    : db.prepare('SELECT * FROM weight_change_requests WHERE athlete_id = ? ORDER BY requested_at DESC').all(athleteId);
}

export function getWeightChangeCount(athleteId, liftType) {
  return weightChangeRequestsRepo.countApproved(athleteId, liftType);
}

export function cancelWeightChange(id) {
  return weightChangeRequestsRepo.setApproved(id, false);
}
