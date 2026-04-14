import type { Job } from 'bullmq';
import { Queue, Worker } from 'bullmq';
import { config } from '../config';
import { logger } from '../config/logger';

const connection = {
  host: new URL(config.redis.url).hostname || 'localhost',
  port: parseInt(new URL(config.redis.url).port || '6379', 10),
};

export const webhookQueue = new Queue('webhook-delivery', { connection });
export const cartCleanupQueue = new Queue('cart-cleanup', { connection });
export const campaignSchedulerQueue = new Queue('campaign-scheduler', { connection });
export const emailQueue = new Queue('email-delivery', { connection });

export function createWorker(queueName: string, processor: (job: Job) => Promise<void>, concurrency = 5): Worker {
  const worker = new Worker(queueName, processor, {
    connection,
    concurrency,
  });

  worker.on('completed', (job) => {
    logger.debug({ jobId: job.id, queue: queueName }, 'Job completed');
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, queue: queueName, err }, 'Job failed');
  });

  return worker;
}
