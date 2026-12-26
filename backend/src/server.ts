import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { startScheduler } from './infrastructure/scheduler/scheduler.js';

async function start(): Promise<void> {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);
  const app = createApp(env.JWT_SECRET, env.FRONTEND_ORIGINS);
  app.listen(env.PORT, '127.0.0.1', () => {
    console.log(`ContractGuard API listening on 127.0.0.1:${env.PORT}`);
    startScheduler();
  });
}

start().catch((error: unknown) => {
  console.error('Unable to start ContractGuard API', error);
  process.exitCode = 1;
});
