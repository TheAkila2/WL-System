import { Router } from 'express';
import * as sessionController from '../controllers/session.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', sessionController.getSessions);
router.get('/:id', sessionController.getSession);
router.get('/:id/athletes', sessionController.getSessionAthletes);
router.post('/', protect, authorize('admin', 'technical'), sessionController.createSession);
router.put('/:id', protect, authorize('admin', 'technical'), sessionController.updateSession);
router.delete('/:id', protect, authorize('admin'), sessionController.deleteSession);
router.post('/:id/start', protect, authorize('admin', 'technical'), sessionController.startSession);
router.post('/:id/end', protect, authorize('admin', 'technical'), sessionController.endSession);
router.delete('/:id/attempts/clear', protect, authorize('admin', 'technical'), sessionController.clearSessionAttempts);

export default router;
