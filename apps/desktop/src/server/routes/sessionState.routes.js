import { Router } from 'express';
import SessionStateMachine from '../services/sessionState.service.js';

const router = Router();

// NOTE: ported as unauthenticated to match the web app's current behavior
// exactly (these routes have no protect/authorize middleware there either -
// flagged separately as a security gap worth fixing, not silently changed
// here per the behavior-parity decision).

router.get('/:sessionId/state-config', async (req, res) => {
  const result = await SessionStateMachine.getSessionStateConfig(req.params.sessionId);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/weigh-in', async (req, res) => {
  const result = await SessionStateMachine.startWeighIn(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/complete-weigh-in', async (req, res) => {
  const result = await SessionStateMachine.completeWeighIn(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/start-competition', async (req, res) => {
  const result = await SessionStateMachine.startCompetition(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/start-snatch', async (req, res) => {
  const result = await SessionStateMachine.startSnatchPhase(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/complete-snatch', async (req, res) => {
  const result = await SessionStateMachine.completeSnatchPhase(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/start-clean-jerk', async (req, res) => {
  const result = await SessionStateMachine.startCleanJerkPhase(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/transitions/complete-clean-jerk', async (req, res) => {
  const result = await SessionStateMachine.completeCleanJerkPhase(req.params.sessionId, req.user?.id);
  res.status(result.success ? 200 : 400).json(result);
});

router.get('/:sessionId/weigh-in-summary', async (req, res) => {
  const result = await SessionStateMachine.getWeighInSummary(req.params.sessionId);
  res.status(result.success ? 200 : 400).json(result);
});

router.post('/:sessionId/weigh-in-athlete', async (req, res) => {
  const { athleteId, bodyWeightKg, startWeightKg } = req.body;
  if (!athleteId || bodyWeightKg === undefined) {
    return res.status(400).json({ success: false, error: 'Missing required fields: athleteId, bodyWeightKg' });
  }
  const result = await SessionStateMachine.markAthleteWeighedIn(athleteId, bodyWeightKg, startWeightKg);
  res.status(result.success ? 200 : 400).json(result);
});

router.get('/:sessionId/next-lifter', async (req, res) => {
  const { phase } = req.query;
  if (!phase) {
    return res.status(400).json({ success: false, error: 'Missing required query parameter: phase (snatch or clean_jerk)' });
  }
  const result = await SessionStateMachine.getNextLifter(req.params.sessionId, phase);
  res.status(result.success ? 200 : 400).json(result);
});

router.get('/:sessionId/state-history', async (req, res) => {
  const { limit = 50 } = req.query;
  const result = await SessionStateMachine.getSessionStateHistory(req.params.sessionId, parseInt(limit, 10));
  res.status(result.success ? 200 : 400).json(result);
});

export default router;
