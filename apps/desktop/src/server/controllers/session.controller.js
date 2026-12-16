import * as sessionsRepo from '../db/sessions.js';
import * as competitionsRepo from '../db/competitions.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitToSession } from '../socket/index.js';

// Call-clock / venue-display / athlete-intro endpoints (callAthleteToStage,
// stopCallClock, startIntervalTimer, etc.) are deferred past v1 along with
// the rest of the big-screen presentation system - out of scope for the
// core "run a competition and record results offline" goal.

export const getSessions = async (req, res, next) => {
  try {
    const { competitionId, status } = req.query;
    let sessions = sessionsRepo.getAll(competitionId || null);
    if (status) sessions = sessions.filter((s) => s.status === status);
    res.status(200).json({ success: true, count: sessions.length, data: sessions });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (req, res, next) => {
  try {
    const session = sessionsRepo.getById(req.params.id);
    if (!session) throw new AppError('Session not found', 404);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

function resolveCurrentCompetitionId() {
  const all = competitionsRepo.getAll();
  if (all.length === 0) return null;
  const active = all.find((c) => c.status === 'active');
  return (active || all[0]).id;
}

export const createSession = async (req, res, next) => {
  try {
    const sessionData = { ...req.body };

    if (sessionData.weight_classes && !Array.isArray(sessionData.weight_classes)) {
      sessionData.weight_classes = [sessionData.weight_classes];
    }
    if (!sessionData.weight_classes || sessionData.weight_classes.length === 0) {
      sessionData.weight_classes = sessionData.weight_category ? [sessionData.weight_category] : [];
    }
    sessionData.weight_classes = JSON.stringify(sessionData.weight_classes);

    if (!sessionData.competition_id) {
      const competitionId = resolveCurrentCompetitionId();
      if (!competitionId) throw new AppError('No competition found. Please create a competition first.', 400);
      sessionData.competition_id = competitionId;
    }

    const session = sessionsRepo.create(sessionData);
    res.status(201).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const updateSession = async (req, res, next) => {
  try {
    if (!sessionsRepo.getRaw(req.params.id)) throw new AppError('Session not found', 404);

    const updates = { ...req.body };
    if (updates.weight_classes && Array.isArray(updates.weight_classes)) {
      updates.weight_classes = JSON.stringify(updates.weight_classes);
    }

    const session = sessionsRepo.update(req.params.id, updates);
    emitToSession(session.id, 'session:updated', session);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const deleteSession = async (req, res, next) => {
  try {
    sessionsRepo.remove(req.params.id);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

export const startSession = async (req, res, next) => {
  try {
    if (!sessionsRepo.getRaw(req.params.id)) throw new AppError('Session not found', 404);
    const session = sessionsRepo.start(req.params.id);
    req.app.get('io')?.emit('session:started', session);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const endSession = async (req, res, next) => {
  try {
    if (!sessionsRepo.getRaw(req.params.id)) throw new AppError('Session not found', 404);
    const session = sessionsRepo.end(req.params.id);
    req.app.get('io')?.emit('session:ended', session);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const clearSessionAttempts = async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    if (!sessionsRepo.getRaw(sessionId)) throw new AppError('Session not found', 404);

    getDb().prepare('DELETE FROM attempts WHERE session_id = ?').run(sessionId);
    req.app.get('io')?.emit('attempts:cleared', { sessionId });

    res.status(200).json({ success: true, message: 'All attempts cleared successfully' });
  } catch (error) {
    next(error);
  }
};

export const getSessionAthletes = async (req, res, next) => {
  try {
    const db = getDb();
    const athletes = db
      .prepare('SELECT * FROM athletes WHERE session_id = ? ORDER BY weight_category ASC, start_number ASC')
      .all(req.params.id)
      .map((a) => ({ ...a, team: a.team_id ? db.prepare('SELECT * FROM teams WHERE id = ?').get(a.team_id) : null }));

    res.status(200).json({ success: true, athletes });
  } catch (error) {
    next(error);
  }
};
