import authRoutes from './auth.routes.js';
import competitionRoutes from './competition.routes.js';
import teamRoutes from './team.routes.js';
import sessionRoutes from './session.routes.js';
import sessionStateRoutes from './sessionState.routes.js';
import athleteRoutes from './athlete.routes.js';
import attemptRoutes from './attempt.routes.js';
import weightChangeRoutes from './weightChange.routes.js';
import uploadRoutes from './upload.routes.js';
import systemRoutes from './system.routes.js';
import licenseRoutes from './license.routes.js';
import technicalRoutes from './technical.routes.js';

export const setupRoutes = (app) => {
  app.use('/api/auth', authRoutes);
  app.use('/api/system', systemRoutes);
  app.use('/api/license', licenseRoutes);
  app.use('/api/technical', technicalRoutes);
  app.use('/api/competitions', competitionRoutes);
  app.use('/api/teams', teamRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/sessions', sessionStateRoutes);
  app.use('/api/athletes', athleteRoutes);
  app.use('/api/attempts', attemptRoutes);
  app.use('/api/weight-changes', weightChangeRoutes);
  app.use('/api/uploads', uploadRoutes);
};
