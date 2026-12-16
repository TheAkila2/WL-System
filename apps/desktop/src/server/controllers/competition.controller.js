import * as competitionsRepo from '../db/competitions.js';
import { AppError } from '../middleware/errorHandler.js';

// LiftSync manages a single current competition at a time, matching the
// web app's singleton model: an "active" one if present, otherwise the
// most recently created one.
function findCurrent() {
  const all = competitionsRepo.getAll();
  if (all.length === 0) return null;
  return all.find((c) => c.status === 'active') || all[0];
}

export const getCurrentCompetition = async (req, res, next) => {
  try {
    const current = findCurrent();
    res.status(200).json({ success: true, data: current ? competitionsRepo.getById(current.id) : null });
  } catch (error) {
    next(error);
  }
};

export const initializeCompetition = async (req, res, next) => {
  try {
    const existing = findCurrent();
    if (existing) {
      throw new AppError(
        'A competition already exists. Please delete the existing competition first or use the update endpoint to modify it.',
        409
      );
    }

    const { name, date, location } = req.body;
    if (!name || !name.trim()) throw new AppError('Competition name is required', 400);
    if (!date) throw new AppError('Date is required', 400);
    if (!location || !location.trim()) throw new AppError('Location is required', 400);

    const competition = competitionsRepo.create({ ...req.body, status: 'active' });
    res.status(201).json({ success: true, data: competition });
  } catch (error) {
    next(error);
  }
};

export const updateCurrentCompetition = async (req, res, next) => {
  try {
    const existing = findCurrent();
    const competition = existing
      ? competitionsRepo.update(existing.id, req.body)
      : competitionsRepo.create({ ...req.body, status: 'active' });

    req.app.get('io')?.emit('competition:updated', competition);
    res.status(200).json({ success: true, data: competition });
  } catch (error) {
    next(error);
  }
};

export const setActiveSession = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) throw new AppError('sessionId is required', 400);

    const current = findCurrent();
    if (!current) throw new AppError('No competition found', 404);

    const competition = competitionsRepo.update(current.id, { active_session_id: sessionId });
    res.status(200).json({ success: true, data: competition });
  } catch (error) {
    next(error);
  }
};

export const deleteCompetition = async (req, res, next) => {
  try {
    const { competitionId } = req.params;
    if (!competitionId) throw new AppError('Competition ID is required', 400);

    competitionsRepo.remove(competitionId);
    res.status(200).json({ success: true, message: 'Competition deleted successfully' });
  } catch (error) {
    next(error);
  }
};
