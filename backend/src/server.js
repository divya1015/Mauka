import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { startAutoSyncScheduler } from './services/autoSync.service.js';

async function start() {
  if (env.mongodbUri) {
    await connectDatabase(env.mongodbUri);
    console.log('Connected to MongoDB');
    startAutoSyncScheduler();
  } else {
    console.warn('MONGODB_URI is not set; starting API without a database connection.');
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`MAUKA backend listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start MAUKA backend:', err);
  process.exit(1);
});
