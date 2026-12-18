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

router.post('/:id/interval-timer/start', protect, authorize('admin', 'technical'), sessionController.startIntervalTimer);
router.post('/:id/interval-timer/stop', protect, authorize('admin', 'technical'), sessionController.stopIntervalTimer);
router.post('/:id/default-screen/start', protect, authorize('admin', 'technical'), sessionController.startDefaultScreen);
router.post('/:id/default-screen/stop', protect, authorize('admin', 'technical'), sessionController.stopDefaultScreen);
router.post('/:id/athlete-intro/start', protect, authorize('admin', 'technical'), sessionController.startAthleteIntro);
router.post('/:id/athlete-intro/stop', protect, authorize('admin', 'technical'), sessionController.stopAthleteIntro);
router.post('/:id/call-athlete', protect, authorize('admin', 'technical'), sessionController.callAthlete);
router.post('/:id/stop-call-clock', protect, authorize('admin', 'technical'), sessionController.stopCallClock);

export default router;
