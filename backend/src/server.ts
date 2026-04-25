import 'dotenv/config';
import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  await connectDB();

  const port = Number(env.PORT);
  app.listen(port, () => {
    logger.info(`Server running on http://localhost:${port} [${env.NODE_ENV}]`);
  });
}

bootstrap().catch((err) => {
  logger.error('Fatal: failed to start server', err);
  process.exit(1);
});
