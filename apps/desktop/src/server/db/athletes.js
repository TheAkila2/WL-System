import crypto from 'crypto';
import { getDb } from './connection.js';

const COLUMNS = [
  'name', 'country', 'birth_date', 'gender', 'weight_category', 'body_weight', 'team_id',
  'coach_name', 'start_number', 'lot_number', 'session_id', 'opening_snatch', 'opening_clean_jerk',
  'best_snatch', 'best_clean_and_jerk', 'total', 'sinclair_total', 'rank', 'medal',
  'medal_manual_override', 'total_completed_at', 'body_weight_kg', 'weigh_in_date', 'weighed_in',
  'start_weight_kg', 'weigh_in_completed_at', 'is_dq', 'photo_url',
];

// better-sqlite3 only binds numbers/strings/bigints/buffers/null - JS
// booleans (e.g. is_dq, weighed_in sent as true/false from the frontend)
// throw at bind time otherwise, so coerce them to 0/1 here.
function bindable(value) {
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

function attachRelations(db, athlete) {
  if (!athlete) return athlete;
  const session = athlete.session_id
    ? db.prepare('SELECT * FROM sessions WHERE id = ?').get(athlete.session_id)
    : null;
  const team = athlete.team_id ? db.prepare('SELECT * FROM teams WHERE id = ?').get(athlete.team_id) : null;
  return { ...athlete, session, team };
}

export function getAll(sessionId = null) {
  const db = getDb();
  const rows = sessionId
    ? db.prepare('SELECT * FROM athletes WHERE session_id = ? ORDER BY start_number ASC').all(sessionId)
    : db.prepare('SELECT * FROM athletes ORDER BY start_number ASC').all();
  return rows.map((a) => attachRelations(db, a));
}

export function getById(id) {
  const db = getDb();
  const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(id);
  return attachRelations(db, athlete);
}

export function getRaw(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM athletes WHERE id = ?').get(id);
}

export function create(input) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const cols = COLUMNS.filter((c) => input[c] !== undefined);
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(
    `INSERT INTO athletes (id, ${cols.join(', ')}, created_at, updated_at) VALUES (?, ${placeholders}, ?, ?)`
  ).run(id, ...cols.map((c) => bindable(input[c])), now, now);
  return getById(id);
}

export function update(id, updates) {
  const db = getDb();
  const cols = COLUMNS.filter((c) => updates[c] !== undefined);
  if (cols.length === 0) return getById(id);
  const setClause = cols.map((c) => `${c} = ?`).join(', ');
  db.prepare(`UPDATE athletes SET ${setClause}, updated_at = ? WHERE id = ?`).run(
    ...cols.map((c) => bindable(updates[c])),
    new Date().toISOString(),
    id
  );
  return getById(id);
}

export function remove(id) {
  const db = getDb();
  db.prepare('DELETE FROM athletes WHERE id = ?').run(id);
  return { success: true };
}

// Replaces the `leaderboard` view - computed fresh on every call rather than
// materialized, which is cheap at single-competition/modest-athlete-count
// scale (see plan: no caching layer in v1).
export function getLeaderboard(sessionId = null) {
  const db = getDb();
  const where = sessionId ? 'WHERE a.session_id = ?' : '';
  const params = sessionId ? [sessionId] : [];
  const rows = db
    .prepare(
      `SELECT a.*, t.name AS team_name, s.name AS session_name
       FROM athletes a
       LEFT JOIN teams t ON a.team_id = t.id
       LEFT JOIN sessions s ON a.session_id = s.id
       ${where}
       ORDER BY (a.rank IS NULL) ASC, a.rank ASC`
    )
    .all(...params);
  return rows;
}
