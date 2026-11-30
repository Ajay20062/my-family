import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 4000;
const { server, db, close } = await createApp({
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  dataDir: process.env.DATA_DIR,
});
server.listen(port, () =>
  console.log(`Family app running at http://localhost:${port} using ${db.kind}`)
);

// Close the database cleanly on Ctrl+C or container stop.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await close();
    process.exit(0);
  });
}
