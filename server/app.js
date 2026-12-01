import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { openDatabase } from './db.js';
import { authRoutes, requireAuth, verifyToken } from './auth.js';
import { familyRoutes } from './family.js';
import { resourceRoutes } from './resources.js';
import { photoRoutes } from './photos.js';
import { HttpError } from './validate.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Uses JWT_SECRET if provided, otherwise creates one once and keeps it in the data folder.
function loadSecret(dataDir) {
  const file = path.join(dataDir, 'jwt-secret');
  if (!existsSync(file)) writeFileSync(file, randomBytes(48).toString('hex'), { mode: 0o600 });
  return readFileSync(file, 'utf8');
}

export async function createApp({ dataDir = path.join(root, 'data'), mongoUri, jwtSecret } = {}) {
  mkdirSync(dataDir, { recursive: true });
  const secret = jwtSecret || loadSecret(dataDir);
  const db = await openDatabase({ mongoUri, dataDir });
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);

  // Live updates: clients are told which list changed, then re-fetch it through the API.
  const live = {
    changed: (familyId, resource) => io.to(`family:${familyId}`).emit('changed', resource),
    move: (userId, familyId) => {
      for (const socket of io.sockets.sockets.values()) {
        if (socket.data.userId !== userId) continue;
        for (const room of socket.rooms) if (room.startsWith('family:')) socket.leave(room);
        if (familyId) socket.join(`family:${familyId}`);
      }
    },
  };

  io.use(async (socket, next) => {
    try {
      const user = await db.users.findOne({
        _id: verifyToken(socket.handshake.auth.token, secret),
      });
      if (!user) throw new Error();
      socket.data = { userId: user._id, familyId: user.familyId };
      next();
    } catch {
      next(new Error('Please log in'));
    }
  });
  io.on('connection', (socket) => {
    if (socket.data.familyId) socket.join(`family:${socket.data.familyId}`);
  });

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    next();
  });
  app.use(express.json({ limit: '50kb' }));
  app.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  app.use('/api/auth', authRoutes(db, secret));
  const api = express.Router();
  api.use(requireAuth(db, secret));
  api.use(familyRoutes(db, live));
  api.use((req, res, next) => {
    if (!req.user.familyId) throw new HttpError(403, 'Create or join a family first');
    next();
  });
  api.use(resourceRoutes(db, live));
  api.use(photoRoutes(db, live, dataDir));
  app.use('/api', api);
  app.use('/api', () => {
    throw new HttpError(404, 'Not found');
  });

  const dist = path.join(root, 'client', 'dist');
  app.use(express.static(dist));
  app.get('/{*page}', (req, res) => {
    if (!existsSync(path.join(dist, 'index.html')))
      return res.status(503).send('Run "npm run build" first.');
    res.sendFile('index.html', { root: dist });
  });

  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE')
      return res.status(413).json({ error: 'Photo must be under 5 MB' });
    if (err.code === 11000 || err.errorType === 'uniqueViolated')
      return res.status(409).json({ error: 'That already exists' });
    const status = err.status || (err.name === 'MulterError' ? 400 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
  });

  const close = async () => {
    await new Promise((resolve) => io.close(resolve));
    await db.close();
  };
  return { app, server, db, close };
}
