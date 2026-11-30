import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';

async function start() {
  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI);
  }
  app.listen(env.PORT, () => console.log(`StudyBloom server listening on port ${env.PORT}`));
}

start().catch((error) => {
  console.error('Failed to start server:', error instanceof Error ? error.message : error);
  process.exit(1);
});
