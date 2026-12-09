import crypto from 'crypto';
import { getDb } from './connection.js';

const COLUMNS = [
  'athlete_id', 'session_id', 'lift_type', 'attempt_number', 'weight', 'result',
  'referee_left', 'referee_center', 'referee_right', 'edit_count', 'weight_changed', 'timestamp',
];

function attachRelations(db, attempt) {
  if (!attempt) return attempt;
  const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(attempt.athlete_id);
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(attempt.session_id);
  return { ...attempt, athlete, session };
}

export function getAll(filters = {}) {
  const db = getDb();
  const { athleteId, sessionId, liftType, limit = 50, offset = 0 } = filters;

  const conditions = [];
  const params = [];
  if (athleteId) {
    conditions.push('athlete_id = ?');
    params.push(athleteId);
  }
  if (sessionId) {
    conditions.push('session_id = ?');
    params.push(sessionId);
  }
  if (liftType) {
    conditions.push('lift_type = ?');
    params.push(liftType);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS n FROM attempts ${where}`).get(...params).n;
  const rows = db
    .prepare(`SELECT * FROM attempts ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const data = rows.map((a) => attachRelations(db, a));
  data._pagination = { total, limit, offset, hasMore: offset + limit < total };
  return data;
}

export function getById(id) {
  const db = getDb();
  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(id);
  return attachRelations(db, attempt);
}

export function getRaw(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM attempts WHERE id = ?').get(id);
}

export function create(input) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { timestamp: now, ...input };
  const cols = COLUMNS.filter((c) => payload[c] !== undefined);
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(
    `INSERT INTO attempts (id, ${cols.join(', ')}, created_at, updated_at) VALUES (?, ${placeholders}, ?, ?)`
  ).run(id, ...cols.map((c) => payload[c]), now, now);
  return getById(id);
}

export function update(id, updates) {
  const db = getDb();
  const cols = COLUMNS.filter((c) => updates[c] !== undefined);
  if (cols.length === 0) return getById(id);
  const setClause = cols.map((c) => `${c} = ?`).join(', ');
  db.prepare(`UPDATE attempts SET ${setClause}, updated_at = ? WHERE id = ?`).run(
    ...cols.map((c) => updates[c]),
    new Date().toISOString(),
    id
  );
  return getById(id);
}

// Replaces the Postgres BEFORE UPDATE trigger that auto-computed `result`
// from the three referee columns via validate_attempt_result() - the
// decision logic itself lives in services/scoring.service.js, this just
// writes the referee column + the computed result in one update.
export function recordRefereeDecision(attemptId, position, decision, computedResult) {
  const db = getDb();
  const field = `referee_${position}`;
  db.prepare(`UPDATE attempts SET ${field} = ?, result = ?, updated_at = ? WHERE id = ?`).run(
    decision,
    computedResult,
    new Date().toISOString(),
    attemptId
  );
  return getById(attemptId);
}

export function remove(id) {
  const db = getDb();
  db.prepare('DELETE FROM attempts WHERE id = ?').run(id);
  return { success: true };
}
