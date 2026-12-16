import crypto from 'crypto';
import { getDb } from './connection.js';

export function getBySession(sessionId) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM weight_change_requests WHERE session_id = ? ORDER BY requested_at DESC')
    .all(sessionId);
}

export function getByAthlete(athleteId) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM weight_change_requests WHERE athlete_id = ? ORDER BY requested_at DESC')
    .all(athleteId);
}

export function create({ athleteId, sessionId, liftType, attemptNumber, oldWeight, newWeight, requestedBy, notes }) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO weight_change_requests
      (id, athlete_id, session_id, lift_type, attempt_number, old_weight, new_weight, requested_at, requested_by, approved, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, athleteId, sessionId, liftType, attemptNumber, oldWeight, newWeight, now, requestedBy || null, notes || null, now);
  return getById(id);
}

export function getById(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM weight_change_requests WHERE id = ?').get(id);
}

export function countApproved(athleteId, liftType) {
  const db = getDb();
  return db
    .prepare('SELECT COUNT(*) AS n FROM weight_change_requests WHERE athlete_id = ? AND lift_type = ? AND approved = 1')
    .get(athleteId, liftType).n;
}

export function setApproved(id, approved) {
  const db = getDb();
  db.prepare('UPDATE weight_change_requests SET approved = ? WHERE id = ?').run(approved ? 1 : 0, id);
  return getById(id);
}
