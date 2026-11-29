import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 4000;
const { server, db } = await createApp({
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  dataDir: process.env.DATA_DIR,
});
server.listen(port, () => console.log(`Family app running at http://localhost:${port} using ${db.kind}`));
