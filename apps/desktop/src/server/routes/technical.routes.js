import { Router } from 'express';
import * as technicalController from '../controllers/technical.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/sessions/:id/sheet', protect, technicalController.getSessionSheet);

export default router;
