import { getDb } from '../db/connection.js';
import { getCurrentEffectiveWeight } from './weightChange.service.js';

function parseWeightCategoryValue(weightCategory) {
  if (!weightCategory || typeof weightCategory !== 'string') return Number.POSITIVE_INFINITY;
  const normalized = weightCategory.trim();
  const isPlusClass = normalized.startsWith('+');
  const numericPart = parseFloat(normalized.replace(/[^\d.]/g, ''));
  if (Number.isNaN(numericPart)) return Number.POSITIVE_INFINITY;
  return isPlusClass ? numericPart + 1000 : numericPart;
}

/**
 * IWF lifting order rules:
 * 1. Lowest declared weight first
 * 2. If tied, lower weight-category first
 * 3. If tied, lowest lot number first
 * 4. If tied, lower attempt number first
 * 5. If tied, failed attempts repeat before fresh ones
 */
export function calculateLiftingOrder(sessionId, liftType = 'snatch') {
  const db = getDb();

  const athletes = db
    .prepare(
      `SELECT a.*, t.name AS team_name, t.logo_url AS team_logo
       FROM athletes a
       LEFT JOIN teams t ON a.team_id = t.id
       WHERE a.session_id = ? AND a.weigh_in_completed_at IS NOT NULL`
    )
    .all(sessionId);

  if (athletes.length === 0) return [];

  const athleteIds = athletes.map((a) => a.id);
  const placeholders = athleteIds.map(() => '?').join(', ');
  const attempts = db
    .prepare(`SELECT * FROM attempts WHERE athlete_id IN (${placeholders}) AND lift_type = ? ORDER BY attempt_number ASC`)
    .all(...athleteIds, liftType);

  const withOrder = athletes
    .map((athlete) => {
      const athleteAttempts = attempts.filter((a) => a.athlete_id === athlete.id);
      const completedAttempts = athleteAttempts.filter((a) => a.result !== 'pending');
      const nextAttemptNumber = completedAttempts.length + 1;

      if (nextAttemptNumber > 3) return null;

      let requestedWeight;
      const lastAttempt = completedAttempts[completedAttempts.length - 1];

      if (nextAttemptNumber === 1) {
        const changedWeight = getCurrentEffectiveWeight(athlete.id, liftType);
        requestedWeight = changedWeight || (liftType === 'snatch' ? athlete.opening_snatch : athlete.opening_clean_jerk);
      } else if (lastAttempt?.result === 'good') {
        const changedWeight = getCurrentEffectiveWeight(athlete.id, liftType);
        requestedWeight = changedWeight || lastAttempt.weight + 1;
      } else {
        requestedWeight = lastAttempt?.weight || (liftType === 'snatch' ? athlete.opening_snatch : athlete.opening_clean_jerk);
      }

      return {
        athlete_id: athlete.id,
        name: athlete.name,
        country: athlete.country,
        start_number: athlete.start_number,
        body_weight: athlete.body_weight,
        weight_category: athlete.weight_category,
        lot_number: athlete.lot_number,
        team_name: athlete.team_name,
        team_logo: athlete.team_logo,
        attempt_number: nextAttemptNumber,
        requested_weight: requestedWeight,
        last_attempt_result: lastAttempt?.result || null,
        attempts_completed: completedAttempts.length,
        attempts: athleteAttempts.map((a) => ({ number: a.attempt_number, weight: a.weight, result: a.result })),
      };
    })
    .filter((a) => a !== null)
    .sort((a, b) => {
      if (a.requested_weight !== b.requested_weight) return a.requested_weight - b.requested_weight;

      const aCat = parseWeightCategoryValue(a.weight_category);
      const bCat = parseWeightCategoryValue(b.weight_category);
      if (aCat !== bCat) return aCat - bCat;

      if (a.lot_number !== b.lot_number) return (a.lot_number || 999) - (b.lot_number || 999);
      if (a.attempt_number !== b.attempt_number) return a.attempt_number - b.attempt_number;

      // NOTE: checks for a 'fail' result value that the system never actually
      // produces (attempts.result is 'good'/'no-lift'/'pending') - ported
      // verbatim from the original, which makes this branch always a no-op.
      // See the Phase 3 bug report for a recommendation on whether to fix.
      const aFailed = a.last_attempt_result === 'fail' ? 0 : 1;
      const bFailed = b.last_attempt_result === 'fail' ? 0 : 1;
      if (aFailed !== bFailed) return aFailed - bFailed;

      return (a.start_number || 0) - (b.start_number || 0);
    });

  return withOrder;
}

export function getCurrentLiftingPositions(sessionId, liftType = 'snatch') {
  const order = calculateLiftingOrder(sessionId, liftType);
  return { current: order[0] || null, onDeck: order[1] || null, inHole: order[2] || null, fullOrder: order };
}

export function isAthleteCurrentLifter(sessionId, athleteId, liftType) {
  const positions = getCurrentLiftingPositions(sessionId, liftType);
  return positions.current?.athlete_id === athleteId;
}
