import * as athletesRepo from '../db/athletes.js';
import * as attemptsRepo from '../db/attempts.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Full scoring sheet for a session: every athlete (with team) plus
// their attempts split into snatch/clean & jerk, in the shape the Technical
// Panel's SessionSheet component expects. Auto-creates each athlete's first
// attempt (pending, weight = their declared opening weight) the first time
// it's missing, the same way the original web app's getSessionSheet does -
// otherwise weigh-in alone never produces a visible attempt-1 cell.
// @route   GET /api/technical/sessions/:id/sheet
// @access  Private
export const getSessionSheet = async (req, res, next) => {
  try {
    const { id: sessionId } = req.params;
    const db = getDb();

    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
    if (!session) throw new AppError('Session not found', 404);

    const athletes = athletesRepo.getAll(sessionId);
    const attempts = db
      .prepare('SELECT * FROM attempts WHERE session_id = ? ORDER BY attempt_number ASC')
      .all(sessionId);

    const attemptsByAthlete = new Map();
    for (const attempt of attempts) {
      if (!attemptsByAthlete.has(attempt.athlete_id)) {
        attemptsByAthlete.set(attempt.athlete_id, { snatch_attempts: [], clean_jerk_attempts: [] });
      }
      const bucket = attemptsByAthlete.get(attempt.athlete_id);
      if (attempt.lift_type === 'snatch') bucket.snatch_attempts.push(attempt);
      else bucket.clean_jerk_attempts.push(attempt);
    }

    const sheet = athletes.map((athlete) => {
      const bucket = attemptsByAthlete.get(athlete.id) || { snatch_attempts: [], clean_jerk_attempts: [] };
      let snatchAttempts = bucket.snatch_attempts;
      let cleanJerkAttempts = bucket.clean_jerk_attempts;

      if (athlete.opening_snatch && !snatchAttempts.some((a) => a.attempt_number === 1)) {
        const created = attemptsRepo.create({
          athlete_id: athlete.id,
          session_id: sessionId,
          lift_type: 'snatch',
          attempt_number: 1,
          weight: athlete.opening_snatch,
          result: 'pending',
        });
        snatchAttempts = [created, ...snatchAttempts];
      }

      if (athlete.opening_clean_jerk && !cleanJerkAttempts.some((a) => a.attempt_number === 1)) {
        const created = attemptsRepo.create({
          athlete_id: athlete.id,
          session_id: sessionId,
          lift_type: 'clean_and_jerk',
          attempt_number: 1,
          weight: athlete.opening_clean_jerk,
          result: 'pending',
        });
        cleanJerkAttempts = [created, ...cleanJerkAttempts];
      }

      return { ...athlete, snatch_attempts: snatchAttempts, clean_jerk_attempts: cleanJerkAttempts };
    });

    res.status(200).json({ success: true, data: sheet });
  } catch (error) {
    next(error);
  }
};
