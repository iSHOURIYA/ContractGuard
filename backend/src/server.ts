import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';

async function start(): Promise<void> {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);
  const app = createApp(env.JWT_SECRET);
  app.listen(env.PORT, () => {
    console.log(`ContractGuard API listening on port ${env.PORT}`);
  });
}

start().catch((error: unknown) => {
  console.error('Unable to start ContractGuard API', error);
  process.exitCode = 1;
});
