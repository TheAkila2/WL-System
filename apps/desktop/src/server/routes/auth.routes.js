import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/setup-status', authController.getSetupStatus);
router.post('/bootstrap', authController.bootstrap);
router.post('/login', authController.login);
router.post('/auto-login', authController.autoLogin);
router.get('/me', protect, authController.getMe);
router.post('/logout', protect, authController.logout);

export default router;
