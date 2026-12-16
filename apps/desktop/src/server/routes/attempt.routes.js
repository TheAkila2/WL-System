import { Router } from 'express';
import * as attemptController from '../controllers/attempt.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', attemptController.getAttempts);
router.post('/', protect, authorize('admin', 'technical', 'referee'), attemptController.createAttempt);
router.put('/:id', protect, authorize('admin', 'technical', 'referee'), attemptController.updateAttempt);
router.put('/:id/validate', protect, authorize('admin', 'technical', 'referee'), attemptController.validateAttempt);

export default router;
