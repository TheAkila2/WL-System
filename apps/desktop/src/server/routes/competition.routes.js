import { Router } from 'express';
import * as competitionController from '../controllers/competition.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/current', competitionController.getCurrentCompetition);
router.put('/current', protect, authorize('admin', 'technical'), competitionController.updateCurrentCompetition);
router.post('/current/active-session', protect, authorize('admin', 'technical'), competitionController.setActiveSession);
router.post('/initialize', protect, authorize('admin'), competitionController.initializeCompetition);
router.delete('/:competitionId', protect, authorize('admin'), competitionController.deleteCompetition);

export default router;
