import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { errorHandler } from './middleware/errorHandler.js';
import { setupMiddleware } from './middleware/index.js';
import { setupRoutes } from './routes/index.js';
import { setupSocketIO } from './socket/index.js';
import { getConfig } from './config/index.js';
import { getDb } from './db/connection.js';
import { uploadsDir, ensureDirs } from './config/paths.js';
import logger from './utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// The built admin-panel SPA uses React Router's createBrowserRouter (History
// API), which only works over a real HTTP origin - loading it via file://
// gives every route a nonsensical pathname (the full filesystem path) and
// 404s. Serving it from this same local server, with the standard SPA
// catch-all-to-index.html fallback, fixes that without touching the shared
// admin-panel router code.
const RENDERER_DIST_DIR = path.join(__dirname, '../../renderer-dist');

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection (server stays up):', reason);
});
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception (server stays up):', err);
});

export function createApp() {
  getDb(); // ensures migrations run before the first request
  ensureDirs();

  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, { cors: { origin: true, credentials: true } });

  setupMiddleware(app);
  app.set('io', io);
  app.use('/uploads', express.static(uploadsDir));
  setupRoutes(app);
  setupSocketIO(io);

  if (fs.existsSync(RENDERER_DIST_DIR)) {
    app.use(express.static(RENDERER_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(path.join(RENDERER_DIST_DIR, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.json({ message: 'LiftingSocial LiftSync server is running (renderer not built)', version: '1.0.0' });
    });
  }

  app.use(errorHandler);

  return { app, httpServer, io };
}

export function startServer() {
  const { httpServer, io } = createApp();
  const { port } = getConfig();

  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, () => {
      logger.info(`LiftSync server listening on http://localhost:${port}`);
      resolve({ httpServer, io, port });
    });
  });
}

const isMain = process.argv[1] && process.argv[1].endsWith('app.js');
if (isMain) {
  startServer().catch((err) => {
    logger.error('Failed to start server:', err);
    process.exit(1);
  });
}
