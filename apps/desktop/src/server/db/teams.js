import crypto from 'crypto';
import { getDb } from './connection.js';

const COLUMNS = ['name', 'country', 'city', 'contact_email', 'contact_phone', 'logo_url', 'manager_name', 'manager_phone', 'age_category'];

export function getAll() {
  const db = getDb();
  return db.prepare('SELECT * FROM teams ORDER BY name ASC').all();
}

export function getById(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
}

export function create(input) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const cols = COLUMNS.filter((c) => input[c] !== undefined);
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(
    `INSERT INTO teams (id, ${cols.join(', ')}, created_at, updated_at) VALUES (?, ${placeholders}, ?, ?)`
  ).run(id, ...cols.map((c) => input[c]), now, now);
  return getById(id);
}

export function update(id, updates) {
  const db = getDb();
  const cols = COLUMNS.filter((c) => updates[c] !== undefined);
  if (cols.length === 0) return getById(id);
  const setClause = cols.map((c) => `${c} = ?`).join(', ');
  db.prepare(`UPDATE teams SET ${setClause}, updated_at = ? WHERE id = ?`).run(
    ...cols.map((c) => updates[c]),
    new Date().toISOString(),
    id
  );
  return getById(id);
}

export function remove(id) {
  const db = getDb();
  db.prepare('DELETE FROM teams WHERE id = ?').run(id);
  return { success: true };
}

// Mirrors the `team_standings` view: sum of athlete totals per team within
// a competition's sessions, computed on read rather than a materialized view.
export function getStandings(competitionId = null) {
  const db = getDb();
  const where = competitionId ? 'WHERE s.competition_id = ?' : '';
  const params = competitionId ? [competitionId] : [];
  return db
    .prepare(
      `SELECT t.id AS team_id, t.name AS team_name, t.country,
              SUM(a.total) AS team_total, COUNT(a.id) AS athlete_count
       FROM teams t
       JOIN athletes a ON a.team_id = t.id
       JOIN sessions s ON a.session_id = s.id
       ${where}
       GROUP BY t.id
       ORDER BY team_total DESC`
    )
    .all(...params);
}
