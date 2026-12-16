import { getDb } from '../db/connection.js';

// Direct JS ports of the Postgres functions from database/schema.sql and
// database/migrations/002_official_ranking_medals.sql - SQLite has no
// equivalent for these, so they're called explicitly by controllers right
// after the relevant write instead of running as DB triggers.

// 2024 IWF Sinclair coefficients.
export function calculateSinclairCoefficient(bodyWeight, gender) {
  const { a, b } = gender === 'male' ? { a: 0.794358, b: 175.508 } : { a: 0.89726, b: 153.757 };
  if (bodyWeight >= b) return 1;
  const exponent = a * Math.pow(Math.log10(bodyWeight / b), 2);
  return Math.pow(10, exponent);
}

// Majority rules (2 of 3). Any missing decision means the attempt is still
// pending.
export function validateAttemptResult(left, center, right) {
  if (left == null || center == null || right == null) return 'pending';
  const goodCount = [left, center, right].filter((d) => d === 'good').length;
  return goodCount >= 2 ? 'good' : 'no-lift';
}

// Recomputes best_snatch/best_clean_and_jerk/total/sinclair_total and stamps
// total_completed_at the first time total goes from 0 to a real value -
// mirrors update_athlete_totals() including its exact guard semantics.
export function updateAthleteTotals(athleteId) {
  const db = getDb();
  const athlete = db.prepare('SELECT total, body_weight, gender, total_completed_at FROM athletes WHERE id = ?').get(athleteId);
  if (!athlete) return;

  const bestSnatch = db
    .prepare(`SELECT COALESCE(MAX(weight), 0) AS w FROM attempts WHERE athlete_id = ? AND lift_type = 'snatch' AND result = 'good'`)
    .get(athleteId).w;
  const bestCleanJerk = db
    .prepare(`SELECT COALESCE(MAX(weight), 0) AS w FROM attempts WHERE athlete_id = ? AND lift_type = 'clean_and_jerk' AND result = 'good'`)
    .get(athleteId).w;

  const total = bestSnatch + bestCleanJerk;
  const oldTotal = athlete.total || 0;

  let totalCompletedAt = athlete.total_completed_at;
  if (total > 0 && oldTotal === 0 && !totalCompletedAt) {
    totalCompletedAt = new Date().toISOString();
  }

  const sinclair =
    athlete.body_weight && athlete.body_weight > 0 && total > 0
      ? total * calculateSinclairCoefficient(athlete.body_weight, athlete.gender)
      : 0;

  db.prepare(
    `UPDATE athletes SET best_snatch = ?, best_clean_and_jerk = ?, total = ?, total_completed_at = ?, sinclair_total = ?, updated_at = ?
     WHERE id = ?`
  ).run(bestSnatch, bestCleanJerk, total, totalCompletedAt, sinclair, new Date().toISOString(), athleteId);
}

// Official IWF ranking: highest total wins; ties broken by who completed
// their total first. Auto-assigns gold/silver/bronze to the top 3 unless an
// admin has manually overridden that athlete's medal.
export function updateSessionRankings(sessionId) {
  const db = getDb();
  const now = new Date().toISOString();

  const ranked = db
    .prepare(
      `SELECT id FROM athletes WHERE session_id = ? AND total > 0
       ORDER BY total DESC, (total_completed_at IS NULL) ASC, total_completed_at ASC`
    )
    .all(sessionId);

  const tx = db.transaction(() => {
    ranked.forEach((athlete, index) => {
      const rank = index + 1;
      let medal = null;
      const current = db.prepare('SELECT medal_manual_override FROM athletes WHERE id = ?').get(athlete.id);
      if (!current.medal_manual_override) {
        if (rank === 1) medal = 'gold';
        else if (rank === 2) medal = 'silver';
        else if (rank === 3) medal = 'bronze';
      } else {
        medal = db.prepare('SELECT medal FROM athletes WHERE id = ?').get(athlete.id).medal;
      }
      db.prepare('UPDATE athletes SET rank = ?, medal = ?, updated_at = ? WHERE id = ?').run(rank, medal, now, athlete.id);
    });

    db.prepare(
      `UPDATE athletes SET rank = NULL, medal = CASE WHEN medal_manual_override THEN medal ELSE NULL END, updated_at = ?
       WHERE session_id = ? AND total = 0`
    ).run(now, sessionId);
  });
  tx();
}
