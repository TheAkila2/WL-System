import logger from '../utils/logger.js';

let ioInstance = null;

// Room join/leave + timer passthrough ported as-is from the web backend -
// none of this touched Supabase. The Postgres Realtime subscriptions that
// drove attempt/leaderboard/session/weightChange events there are replaced
// in Phase 4 by explicit emitToSession(...) calls added at each mutating
// controller action, since SQLite has no equivalent change-data-capture.
export const setupSocketIO = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id}`);

    socket.on('join:competition', (competitionId) => {
      socket.join(`competition:${competitionId}`);
    });

    socket.on('join:session', (sessionId) => {
      socket.join(`session:${sessionId}`);
    });

    socket.on('leave:competition', (competitionId) => {
      socket.leave(`competition:${competitionId}`);
    });

    socket.on('leave:session', (sessionId) => {
      socket.leave(`session:${sessionId}`);
    });

    socket.on('display:switch', (data) => {
      io.emit('display:switch', data);
    });

    socket.on('timer:start', (data) => {
      io.to(`session:${data.sessionId}`).emit('timer:started', data);
    });

    socket.on('timer:pause', (data) => {
      io.to(`session:${data.sessionId}`).emit('timer:paused', data);
    });

    socket.on('timer:reset', (data) => {
      io.to(`session:${data.sessionId}`).emit('timer:reset', data);
    });

    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.IO handlers registered');
};

export const emitToSession = (sessionId, event, data) => {
  if (!ioInstance) return;
  ioInstance.to(`session:${sessionId}`).emit(event, data);
};

// Ported as-is, including the original's call-site quirk: callers always
// invoke this with the literal 'clean_jerk' for the C&J side (matching
// weight_change_requests.lift_type), while liftingOrder.service.js's attempts
// query filters by attempts.lift_type ('clean_and_jerk') - so the C&J
// lifting order broadcast finds no attempts and keeps showing opening
// weights. See the Phase 3 bug report. Not fixed here per behavior parity.
export const broadcastLiftingOrderUpdate = async (sessionId, liftType = 'snatch') => {
  if (!ioInstance) return;
  const { getCurrentLiftingPositions } = await import('../services/liftingOrder.service.js');
  const positions = getCurrentLiftingPositions(sessionId, liftType);
  ioInstance.to(`session:${sessionId}`).emit('liftingOrder:updated', { liftType, ...positions });
};
