import { getDb } from '../db/connection.js';
import * as attemptsRepo from '../db/attempts.js';
import * as athletesRepo from '../db/athletes.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateAttemptResult, updateAthleteTotals, updateSessionRankings } from '../services/scoring.service.js';
import { emitToSession, broadcastLiftingOrderUpdate } from '../socket/index.js';
import { pushLeaderboard } from '../services/websiteSync.service.js';

// The original Postgres triggers recalculated an athlete's totals/rankings
// on every attempt INSERT or UPDATE (not just referee decisions) - this
// mirrors that by always recomputing after a write, inside the same
// transaction as the attempt write itself.
function recalculateAfterWrite(athleteId, sessionId) {
  const db = getDb();
  const tx = db.transaction(() => {
    updateAthleteTotals(athleteId);
    updateSessionRankings(sessionId);
  });
  tx();
}

// Matches the original "athletes-changes"/leaderboard broadcast: pushes the
// freshly-recomputed leaderboard to everyone in the session room.
function broadcastLeaderboardUpdate(sessionId) {
  const leaderboard = athletesRepo.getLeaderboard(sessionId);
  emitToSession(sessionId, 'leaderboard:updated', leaderboard);
  pushLeaderboard(sessionId, leaderboard);
}

export const getAttempts = async (req, res, next) => {
  try {
    const { sessionId, athleteId, liftType, limit = 50, offset = 0 } = req.query;
    const attempts = attemptsRepo.getAll({
      sessionId,
      athleteId,
      liftType,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
    });

    res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts,
      pagination: { limit: parseInt(limit, 10), offset: parseInt(offset, 10) },
    });
  } catch (error) {
    next(error);
  }
};

export const createAttempt = async (req, res, next) => {
  try {
    const created = attemptsRepo.create(req.body);
    recalculateAfterWrite(created.athlete_id, created.session_id);
    const attempt = attemptsRepo.getById(created.id);

    emitToSession(attempt.session_id, 'attempt:created', attempt);

    res.status(201).json({ success: true, data: attempt });
  } catch (error) {
    next(error);
  }
};

export const updateAttempt = async (req, res, next) => {
  try {
    const existing = attemptsRepo.getRaw(req.params.id);
    if (!existing) throw new AppError('Attempt not found', 404);

    const wasPending = existing.result === 'pending';
    attemptsRepo.update(req.params.id, req.body);
    recalculateAfterWrite(existing.athlete_id, existing.session_id);
    const attempt = attemptsRepo.getById(req.params.id);

    emitToSession(attempt.session_id, 'attempt:updated', attempt);

    // Mirrors the original: a pending -> resolved transition via the generic
    // update path (not just validateAttempt) also triggers a validated event
    // + leaderboard/lifting-order refresh.
    if (wasPending && attempt.result !== 'pending') {
      emitToSession(attempt.session_id, 'attempt:validated', attempt);
      broadcastLeaderboardUpdate(attempt.session_id);
      await broadcastLiftingOrderUpdate(attempt.session_id, 'snatch');
      await broadcastLiftingOrderUpdate(attempt.session_id, 'clean_jerk');
    }

    res.status(200).json({ success: true, data: attempt });
  } catch (error) {
    next(error);
  }
};

// Records one referee's decision, computes the 2-of-3 majority result, and
// triggers the same totals/rankings recalculation the original DB trigger
// did - replacing what validate_attempt_result() + trigger_update_athlete_totals
// did automatically in Postgres.
export const validateAttempt = async (req, res, next) => {
  try {
    const { result } = req.body;
    const { referee } = req.query;

    if (!referee || !['left', 'center', 'right'].includes(referee)) {
      throw new AppError('Invalid referee position', 400);
    }

    const existing = attemptsRepo.getRaw(req.params.id);
    if (!existing) throw new AppError('Attempt not found', 404);

    const decisions = {
      left: existing.referee_left,
      center: existing.referee_center,
      right: existing.referee_right,
      [referee]: result,
    };
    const computedResult = validateAttemptResult(decisions.left, decisions.center, decisions.right);

    const db = getDb();
    const tx = db.transaction(() => {
      attemptsRepo.recordRefereeDecision(req.params.id, referee, result, computedResult);
      updateAthleteTotals(existing.athlete_id);
      updateSessionRankings(existing.session_id);
    });
    tx();

    const attempt = attemptsRepo.getById(req.params.id);
    emitToSession(attempt.session_id, 'attempt:updated', attempt);

    if (existing.result === 'pending' && attempt.result !== 'pending') {
      emitToSession(attempt.session_id, 'attempt:validated', attempt);
      broadcastLeaderboardUpdate(attempt.session_id);
      await broadcastLiftingOrderUpdate(attempt.session_id, 'snatch');
      await broadcastLiftingOrderUpdate(attempt.session_id, 'clean_jerk');
    }

    res.status(200).json({ success: true, data: attempt });
  } catch (error) {
    next(error);
  }
};
