import crypto from 'crypto';
import { getDb } from './connection.js';

const COLUMNS = [
  'competition_id', 'name', 'session_number', 'weight_category', 'weight_classes',
  'active_weight_class', 'gender', 'start_time', 'end_time', 'status', 'current_lift',
  'weigh_in_start', 'weigh_in_end', 'state', 'current_phase', 'weigh_in_completed_at',
  'snatch_started_at', 'snatch_completed_at', 'clean_jerk_started_at', 'clean_jerk_completed_at',
  'locked_phase',
];

function attachRelations(db, session) {
  if (!session) return session;
  const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(session.competition_id);
  const athletes = db
    .prepare('SELECT * FROM athletes WHERE session_id = ? ORDER BY start_number ASC')
    .all(session.id);
  return { ...session, competition, athletes };
}

export function getAll(competitionId = null) {
  const db = getDb();
  const rows = competitionId
    ? db.prepare('SELECT * FROM sessions WHERE competition_id = ? ORDER BY start_time ASC').all(competitionId)
    : db.prepare('SELECT * FROM sessions ORDER BY start_time ASC').all();
  return rows.map((s) => attachRelations(db, s));
}

export function getById(id) {
  const db = getDb();
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
  return attachRelations(db, session);
}

export function getRaw(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
}

export function create(input) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const cols = COLUMNS.filter((c) => input[c] !== undefined);
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(
    `INSERT INTO sessions (id, ${cols.join(', ')}, created_at, updated_at) VALUES (?, ${placeholders}, ?, ?)`
  ).run(id, ...cols.map((c) => input[c]), now, now);
  return getById(id);
}

export function update(id, updates) {
  const db = getDb();
  const cols = COLUMNS.filter((c) => updates[c] !== undefined);
  if (cols.length === 0) return getById(id);
  const setClause = cols.map((c) => `${c} = ?`).join(', ');
  db.prepare(`UPDATE sessions SET ${setClause}, updated_at = ? WHERE id = ?`).run(
    ...cols.map((c) => updates[c]),
    new Date().toISOString(),
    id
  );
  return getById(id);
}

export function start(id) {
  return update(id, { status: 'in-progress', start_time: new Date().toISOString() });
}

export function end(id) {
  return update(id, { status: 'completed', end_time: new Date().toISOString() });
}

export function remove(id) {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  return { success: true };
}
