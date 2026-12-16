import { Router } from 'express';
import * as systemController from '../controllers/system.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/info', protect, systemController.getSystemInfo);
router.get('/website-sync', protect, systemController.getWebsiteSync);
router.put('/website-sync', protect, systemController.updateWebsiteSync);
router.get('/weight-classes', protect, systemController.getWeightClasses);
router.put('/weight-classes', protect, systemController.updateWeightClasses);
router.get('/field-visibility', protect, systemController.getFieldVisibility);
router.put('/field-visibility', protect, systemController.updateFieldVisibility);

export default router;
