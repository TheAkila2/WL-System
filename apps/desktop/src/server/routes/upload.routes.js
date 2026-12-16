import { Router } from 'express';
import multer from 'multer';
import * as uploadController from '../controllers/upload.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/', protect, authorize('admin'), upload.single('file'), uploadController.uploadGenericFile);
router.post('/competitions/upload-image', protect, authorize('admin'), upload.single('logo'), uploadController.uploadCompetitionImage);
router.delete('/competitions/delete-image', protect, authorize('admin'), uploadController.deleteCompetitionImage);
router.post('/athletes/:athleteId/photo', protect, authorize('admin'), upload.single('photo'), uploadController.uploadAthletePhoto);
router.delete('/athletes/:athleteId/photo', protect, authorize('admin'), uploadController.deleteAthletePhoto);
router.post('/competitions/:competitionId/logo', protect, authorize('admin'), upload.single('logo'), uploadController.uploadCompetitionLogo);
router.post('/teams/:teamId/logo', protect, authorize('admin'), upload.single('logo'), uploadController.uploadTeamLogo);

export default router;
