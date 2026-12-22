import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { LICENSE_PUBLIC_KEY_PEM } from '../config/licensing.js';

const publicKey = crypto.createPublicKey(LICENSE_PUBLIC_KEY_PEM);
// Allow a modest amount of clock skew/offline drift before treating an
// expired license as a hard block - this is about tolerance, not security.
const CLOCK_ROLLBACK_TOLERANCE_MS = 60 * 60 * 1000; // 1h

// Set once per app run, the first time the license is checked (at server
// startup). Used to distinguish "expired at a fresh launch" (hard block)
// from "expired while already running" (banner only at first, see
// GRACE_WINDOW_MS below) - see the plan's grace-period requirement.
let launchCheckedValid = null;

// A revoke/expiry discovered mid-session doesn't block instantly (would
// yank the app away mid-attempt); it shows a banner for this long, then
// escalates to a full block on the next check. Logging out and back in
// (or relaunching) always re-checks fresh regardless of this timer.
const GRACE_WINDOW_MS = 15 * 60 * 1000; // 15 min
let graceStartedAt = null;

function canonicalize(row) {
  return JSON.stringify({
    email: row.email,
    name: row.name,
    googleId: row.google_id,
    expiresAt: row.expires_at,
    status: row.status,
    issuedAt: row.issued_at,
  });
}

function verifySignature(row) {
  try {
    const message = Buffer.from(canonicalize(row), 'utf-8');
    const signature = Buffer.from(row.signature, 'base64');
    return crypto.verify(null, message, publicKey, signature);
  } catch {
    return false;
  }
}

function getCachedRow() {
  const db = getDb();
  return db.prepare('SELECT * FROM license WHERE id = 1').get();
}

// Stores a freshly-signed payload from the licensing API (after /activate or
// /verify). Always fail-closed on the read side, regardless of what's here.
export function storeLicense(payload, signature) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO license (id, email, name, google_id, expires_at, status, issued_at, signature, last_seen_local_time, last_verified_online_at)
     VALUES (1, @email, @name, @googleId, @expiresAt, @status, @issuedAt, @signature, @now, @now)
     ON CONFLICT(id) DO UPDATE SET
       email = @email, name = @name, google_id = @googleId, expires_at = @expiresAt,
       status = @status, issued_at = @issuedAt, signature = @signature,
       last_seen_local_time = @now, last_verified_online_at = @now`
  ).run({ ...payload, signature, now });
}

// Bumps the clock-rollback guard without touching the signed payload -
// called periodically while the app runs so a rolled-back system clock gets
// detected relative to recent real usage, not just the last online check.
function touchLastSeen() {
  const db = getDb();
  db.prepare('UPDATE license SET last_seen_local_time = ? WHERE id = 1').run(new Date().toISOString());
}

// Returns one of:
//   { state: 'no-license' }                    - never activated, show the gate
//   { state: 'tampered' }                       - signature invalid, fail closed, show the gate
//   { state: 'valid' }                          - good to go
//   { state: 'blocked', reason }                - expired/revoked at a fresh launch, hard block
//   { state: 'grace', reason }                  - expired/revoked but discovered mid-session, banner only
export function getLicenseStatus() {
  const row = getCachedRow();
  if (!row) {
    launchCheckedValid = launchCheckedValid === null ? false : launchCheckedValid;
    return { state: 'no-license' };
  }

  if (!verifySignature(row)) {
    return { state: 'tampered' };
  }

  const now = Date.now();
  const lastSeen = new Date(row.last_seen_local_time).getTime();
  const clockRolledBack = now < lastSeen - CLOCK_ROLLBACK_TOLERANCE_MS;

  const expired = row.status === 'revoked' || clockRolledBack || new Date(row.expires_at).getTime() <= now;

  touchLastSeen();

  if (!expired) {
    if (launchCheckedValid === null) launchCheckedValid = true;
    graceStartedAt = null;
    return { state: 'valid' };
  }

  const reason = row.status === 'revoked' ? 'revoked' : clockRolledBack ? 'clock-rollback-detected' : 'expired';

  // First check this app run found it already expired -> this is a fresh
  // launch, safe to block. If we previously confirmed it was valid earlier
  // in this same run, we're mid-session - banner only at first, then a
  // hard block once GRACE_WINDOW_MS has passed (see constant above).
  if (launchCheckedValid === null) {
    launchCheckedValid = false;
    return { state: 'blocked', reason };
  }
  if (launchCheckedValid === false) {
    return { state: 'blocked', reason };
  }

  if (graceStartedAt === null) graceStartedAt = now;
  if (now - graceStartedAt >= GRACE_WINDOW_MS) {
    launchCheckedValid = false; // escalate - persists as blocked for the rest of this run
    return { state: 'blocked', reason };
  }
  return { state: 'grace', reason };
}

// Deactivates this install: clears the cached license so the next check
// forces the full Google + activation-code gate again. The remote activation
// code itself is untouched - it can be redeemed again, here or elsewhere.
export function clearLicense() {
  const db = getDb();
  db.prepare('DELETE FROM license WHERE id = 1').run();
  launchCheckedValid = null;
  graceStartedAt = null;
}

export function getLicenseInfo() {
  const row = getCachedRow();
  if (!row) return null;
  return { email: row.email, name: row.name, googleId: row.google_id, expiresAt: row.expires_at, status: row.status };
}
