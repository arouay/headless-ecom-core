import type { Job } from 'bullmq';
import { container } from '../container';
import { WebhookDispatcher } from '../modules/webhooks/webhook.dispatcher';
import { logger } from '../config/logger';
import { createWorker, webhookQueue } from './queue';

export async function enqueueWebhookDelivery(eventId: string): Promise<void> {
  await webhookQueue.add(
    'deliver',
    { eventId },
    {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 60000,
      },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  );
}

export function startWebhookDeliveryWorker(): void {
  const worker = createWorker(
    'webhook-delivery',
    async (job: Job<{ eventId: string }>) => {
      const dispatcher = container.resolve(WebhookDispatcher);
      await dispatcher.deliver(job.data.eventId);
    },
    10,
  );

  logger.info('Webhook delivery worker started');
}
