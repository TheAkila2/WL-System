import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import * as weightChangeService from '../services/weightChange.service.js';
import { emitToSession, broadcastLiftingOrderUpdate } from '../socket/index.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { athleteId, sessionId, liftType, attemptNumber, oldWeight, newWeight, requestedBy, notes } = req.body;

    if (!athleteId || !sessionId || !liftType || !attemptNumber || !oldWeight || !newWeight) {
      throw new AppError('Missing required fields', 400);
    }
    if (!['snatch', 'clean_jerk'].includes(liftType)) {
      throw new AppError('Invalid lift type. Must be "snatch" or "clean_jerk"', 400);
    }
    if (attemptNumber < 1 || attemptNumber > 3) {
      throw new AppError('Attempt number must be between 1 and 3', 400);
    }
    if (oldWeight <= 0 || newWeight <= 0) {
      throw new AppError('Weights must be positive numbers', 400);
    }

    const weightChange = weightChangeService.requestWeightChange({
      athleteId,
      sessionId,
      liftType,
      attemptNumber,
      oldWeight,
      newWeight,
      requestedBy,
      notes,
    });

    emitToSession(sessionId, 'weightChange:created', weightChange);
    await broadcastLiftingOrderUpdate(sessionId, liftType);

    res.status(201).json({ success: true, data: weightChange, message: 'Weight change request created successfully' });
  } catch (error) {
    next(error);
  }
});

router.get('/sessions/:sessionId/weight-changes', async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { liftType } = req.query;
    if (liftType && !['snatch', 'clean_jerk'].includes(liftType)) {
      throw new AppError('Invalid lift type. Must be "snatch" or "clean_jerk"', 400);
    }
    const weightChanges = weightChangeService.getWeightChanges(sessionId, liftType);
    res.json({ success: true, data: weightChanges, count: weightChanges.length });
  } catch (error) {
    next(error);
  }
});

router.get('/athletes/:athleteId/weight-changes', async (req, res, next) => {
  try {
    const { athleteId } = req.params;
    const { liftType } = req.query;
    if (liftType && !['snatch', 'clean_jerk'].includes(liftType)) {
      throw new AppError('Invalid lift type. Must be "snatch" or "clean_jerk"', 400);
    }
    const weightChanges = weightChangeService.getAthleteWeightChanges(athleteId, liftType);
    res.json({ success: true, data: weightChanges, count: weightChanges.length });
  } catch (error) {
    next(error);
  }
});

router.get('/athletes/:athleteId/weight-change-count', async (req, res, next) => {
  try {
    const { athleteId } = req.params;
    const { liftType } = req.query;
    if (!liftType || !['snatch', 'clean_jerk'].includes(liftType)) {
      throw new AppError('Valid lift type is required', 400);
    }
    const count = weightChangeService.getWeightChangeCount(athleteId, liftType);
    res.json({ success: true, data: { count }, canChangeWeight: count < 2 });
  } catch (error) {
    next(error);
  }
});

router.get('/athletes/:athleteId/current-weight', async (req, res, next) => {
  try {
    const { athleteId } = req.params;
    const { liftType } = req.query;
    if (!liftType || !['snatch', 'clean_jerk'].includes(liftType)) {
      throw new AppError('Valid lift type is required', 400);
    }
    const currentWeight = weightChangeService.getCurrentEffectiveWeight(athleteId, liftType);
    res.json({ success: true, data: { athleteId, liftType, currentWeight } });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const canceledChange = weightChangeService.cancelWeightChange(req.params.id);
    if (canceledChange.session_id) {
      emitToSession(canceledChange.session_id, 'weightChange:deleted', { id: req.params.id });
      await broadcastLiftingOrderUpdate(canceledChange.session_id, canceledChange.lift_type);
    }
    res.json({ success: true, data: canceledChange, message: 'Weight change request canceled successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
