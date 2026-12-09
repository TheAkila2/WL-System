import crypto from 'crypto';
import { getDb } from './connection.js';

export function record(sessionId, fromState, toState, changedBy, reason) {
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO session_state_history (id, session_id, from_state, to_state, changed_by, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, sessionId, fromState, toState, changedBy || null, reason || null, new Date().toISOString());
}

export function getBySession(sessionId) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM session_state_history WHERE session_id = ? ORDER BY created_at DESC')
    .all(sessionId);
}
