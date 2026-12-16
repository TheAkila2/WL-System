import { Router } from 'express';
import * as athleteController from '../controllers/athlete.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', athleteController.getAthletes);
router.get('/session/:sessionId', athleteController.getAthletes);
router.get('/:id', athleteController.getAthlete);
router.post('/', protect, authorize('admin', 'technical'), athleteController.createAthlete);
router.put('/:id', protect, authorize('admin', 'technical'), athleteController.updateAthlete);
router.delete('/:id', protect, authorize('admin'), athleteController.deleteAthlete);

export default router;
