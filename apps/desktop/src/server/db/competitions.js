import crypto from 'crypto';
import { getDb } from './connection.js';

const COLUMNS = [
  'name', 'slug', 'description', 'date', 'end_date', 'location', 'venue', 'organizer',
  'contact_email', 'contact_phone', 'status', 'is_published', 'weight_categories',
  'cover_image', 'image_url', 'entry_fee', 'max_participants', 'current_participants',
  'competition_rules', 'sanctioning_body', 'competition_level',
];

export function getAll() {
  const db = getDb();
  return db.prepare('SELECT * FROM competitions ORDER BY date DESC').all();
}

export function getById(id) {
  const db = getDb();
  const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
  if (!competition) return null;
  const sessions = db
    .prepare('SELECT * FROM sessions WHERE competition_id = ? ORDER BY start_time ASC')
    .all(id);
  return { ...competition, sessions };
}

export function create(input) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const cols = COLUMNS.filter((c) => input[c] !== undefined);
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(
    `INSERT INTO competitions (id, ${cols.join(', ')}, created_at, updated_at)
     VALUES (?, ${placeholders}, ?, ?)`
  ).run(id, ...cols.map((c) => input[c]), now, now);
  return getById(id);
}

export function update(id, updates) {
  const db = getDb();
  const cols = COLUMNS.filter((c) => updates[c] !== undefined);
  if (cols.length === 0) return getById(id);
  const setClause = cols.map((c) => `${c} = ?`).join(', ');
  db.prepare(`UPDATE competitions SET ${setClause}, updated_at = ? WHERE id = ?`).run(
    ...cols.map((c) => updates[c]),
    new Date().toISOString(),
    id
  );
  return getById(id);
}

// Mirrors the Postgres enforce_single_active_competition trigger, but as
// application-level logic: demote any other active competition before
// activating this one, atomically.
export function setActive(id) {
  const db = getDb();
  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE competitions SET status = 'completed', updated_at = ? WHERE status = 'active' AND id != ?`
    ).run(now, id);
    db.prepare(`UPDATE competitions SET status = 'active', updated_at = ? WHERE id = ?`).run(now, id);
  });
  tx();
  return getById(id);
}

export function remove(id) {
  const db = getDb();
  db.prepare('DELETE FROM competitions WHERE id = ?').run(id);
  return { success: true };
}
