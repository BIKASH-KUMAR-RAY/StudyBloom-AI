import { setServers } from 'node:dns';
import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';

async function start() {
  if (env.MONGODB_DNS_SERVERS?.length) {
    setServers(env.MONGODB_DNS_SERVERS);
  }
  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI);
  }
  const server = app.listen(env.PORT, () => console.log(`StudyBloom server listening on port ${env.PORT}`));
  const shutdown = () => {
    server.close(() => {
      void mongoose.disconnect().catch((error: unknown) => {
        console.error('Failed to close database connection:', error instanceof Error ? error.message : 'Unknown shutdown error');
        process.exitCode = 1;
      });
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start server:', error instanceof Error ? error.message : error);
  process.exit(1);
});
