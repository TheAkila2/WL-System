import * as athletesRepo from '../db/athletes.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Full scoring sheet for a session: every athlete (with team) plus
// their attempts split into snatch/clean & jerk, in the shape the Technical
// Panel's SessionSheet component expects.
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

    const sheet = athletes.map((athlete) => ({
      ...athlete,
      snatch_attempts: attemptsByAthlete.get(athlete.id)?.snatch_attempts || [],
      clean_jerk_attempts: attemptsByAthlete.get(athlete.id)?.clean_jerk_attempts || [],
    }));

    res.status(200).json({ success: true, data: sheet });
  } catch (error) {
    next(error);
  }
};
