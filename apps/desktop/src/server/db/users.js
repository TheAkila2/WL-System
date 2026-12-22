import crypto from 'crypto';
import { getDb } from './connection.js';

export function count() {
  const db = getDb();
  return db.prepare('SELECT COUNT(*) AS n FROM wl_users').get().n;
}

export function getByEmail(email) {
  const db = getDb();
  return db.prepare('SELECT * FROM wl_users WHERE email = ?').get(email);
}

export function getById(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM wl_users WHERE id = ?').get(id);
}

export function getAll() {
  const db = getDb();
  return db.prepare('SELECT * FROM wl_users ORDER BY created_at ASC').all();
}

export function update(id, { email, name }) {
  const db = getDb();
  db.prepare('UPDATE wl_users SET email = ?, name = ?, updated_at = ? WHERE id = ?').run(
    email,
    name,
    new Date().toISOString(),
    id
  );
  return getById(id);
}

export function create({ email, passwordHash, name, role }) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO wl_users (id, email, password, name, role, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, email, passwordHash, name, role, now, now);
  return getById(id);
}
