import 'reflect-metadata';
import './container'; // Initialize DI container first

import { app } from './app';
import { config } from './config';
import { logger } from './config/logger';
import { testDatabaseConnection, closeDatabasePool } from './config/database';
import { testRedisConnection, closeRedisConnection } from './config/redis';
import { container } from './container';
import { CacheInvalidationHandler } from './shared/events/handlers/cacheInvalidationHandler';
import { WebhookEventHandler } from './shared/events/handlers/webhookHandler';
import { EmailEventHandler } from './shared/events/handlers/emailEventHandler';
import { startWebhookDeliveryWorker } from './jobs/webhookDelivery.job';
import { startCartCleanupWorker, scheduleCartCleanup } from './jobs/cartCleanup.job';
import { startCampaignSchedulerWorker, scheduleCampaignScheduler } from './jobs/campaignScheduler.job';
import { startEmailDeliveryWorker } from './jobs/emailDelivery.job';

async function bootstrap(): Promise<void> {
  try {
    // Test connections
    await testDatabaseConnection();
    await testRedisConnection();

    // Register event handlers via DI
    const cacheHandler = container.resolve(CacheInvalidationHandler);
    cacheHandler.register();

    const webhookHandler = container.resolve(WebhookEventHandler);
    webhookHandler.register();

    const emailHandler = container.resolve(EmailEventHandler);
    emailHandler.register();

    // Start BullMQ workers
    startWebhookDeliveryWorker();
    startCartCleanupWorker();
    startCampaignSchedulerWorker();
    startEmailDeliveryWorker();

    // Schedule recurring jobs
    await scheduleCartCleanup();
    await scheduleCampaignScheduler();

    // Start server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.env} mode`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await closeDatabasePool();
        await closeRedisConnection();
        logger.info('Server shut down complete');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
  }
}

bootstrap();
