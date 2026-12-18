import { Router } from 'express';
import * as licenseController from '../controllers/license.controller.js';

const router = Router();

// Deliberately unauthenticated (see controller comments) - the license gate
// must be checkable before any local user account/login exists.
router.get('/status', licenseController.getStatus);
router.get('/info', licenseController.getInfo);
router.post('/store', licenseController.postStore);
router.post('/google-auth', licenseController.postGoogleAuth);
router.post('/activate', licenseController.postActivate);
router.post('/renew', licenseController.postRenew);
router.post('/clear', licenseController.postClear);
router.post('/verify-remote', licenseController.postVerifyRemote);

export default router;
