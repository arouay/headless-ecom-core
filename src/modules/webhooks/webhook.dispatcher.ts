import { injectable, inject } from 'tsyringe';
import { WebhookRepository } from './webhook.repository';
import { WebhookService } from './webhook.service';
import { generateHmacSignature } from '../../shared/utils/crypto';
import { logger } from '../../config/logger';

const MAX_ATTEMPTS = 5;

@injectable()
export class WebhookDispatcher {
  constructor(
    @inject(WebhookRepository) private repo: WebhookRepository,
    @inject(WebhookService) private service: WebhookService
  ) {}

  async deliver(eventId: string): Promise<void> {
    const event = await this.repo.findEventById(eventId);
    if (!event) {
      logger.error(`Webhook event ${eventId} not found`);
      return;
    }

    const endpoint = await this.repo.findById(event.endpoint_id);
    if (!endpoint) {
      logger.error(`Webhook endpoint ${event.endpoint_id} not found for event ${eventId}`);
      return;
    }

    const payloadString = JSON.stringify(event.payload);
    const signature = generateHmacSignature(payloadString, endpoint.secret);

    try {
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': `sha256=${signature}`,
          'X-Webhook-Event': event.event_type,
          'X-Webhook-ID': event.id,
        },
        body: payloadString,
        signal: AbortSignal.timeout(30000),
      });

      const responseBody = await response.text();

      if (response.ok) {
        await this.service.markDelivered(eventId, response.status, responseBody);
        logger.info(`Webhook event ${eventId} delivered successfully to ${endpoint.url}`);
      } else {
        const nextRetryAt = this.calculateNextRetry(event.attempts + 1);
        await this.service.markFailed(eventId, response.status, responseBody, nextRetryAt);
        logger.warn(
          `Webhook event ${eventId} delivery failed with status ${response.status} to ${endpoint.url}`
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      const nextRetryAt = this.calculateNextRetry(event.attempts + 1);
      await this.service.markFailed(eventId, null, errorMessage, nextRetryAt);
      logger.error(`Webhook event ${eventId} delivery error: ${errorMessage}`);
    }
  }

  private calculateNextRetry(attempts: number): Date | null {
    if (attempts >= MAX_ATTEMPTS) {
      return null; // No more retries
    }

    const delaySeconds = attempts * 60 * Math.pow(2, attempts);
    const nextRetry = new Date();
    nextRetry.setSeconds(nextRetry.getSeconds() + delaySeconds);
    return nextRetry;
  }
}
