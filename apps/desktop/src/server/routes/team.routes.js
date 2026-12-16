import { Router } from 'express';
import * as teamController from '../controllers/team.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', teamController.getTeams);
router.get('/:id', teamController.getTeam);
router.get('/standings/:competitionId', teamController.getTeamStandings);
router.post('/', protect, authorize('admin', 'technical'), teamController.createTeam);
router.put('/:id', protect, authorize('admin', 'technical'), teamController.updateTeam);
router.delete('/:id', protect, authorize('admin'), teamController.deleteTeam);

export default router;
