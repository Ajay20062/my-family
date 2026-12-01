import path from 'node:path';
import os from 'node:os';
import { createApp } from '../server/app.js';

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set when deploying to Vercel');
}
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set when deploying to Vercel');
}

const dataDir = path.join(os.tmpdir(), 'family-app');
const { app } = await createApp({
  dataDir,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
});

export default app;
