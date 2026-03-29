import { injectable, inject } from 'tsyringe';
import type { EventBus } from '../eventBus';
import type { EventType } from '../eventTypes';
import { EventTypes } from '../eventTypes';
import { WebhookService } from '../../../modules/webhooks/webhook.service';
import { DI_TOKENS } from '../../../container';
import { enqueueWebhookDelivery } from '../../../jobs/webhookDelivery.job';
import { logger } from '../../../config/logger';

@injectable()
export class WebhookEventHandler {
  constructor(
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
    @inject(WebhookService) private webhookService: WebhookService,
  ) {}

  register(): void {
    const webhookEvents: EventType[] = [
      EventTypes.ORDER_PLACED,
      EventTypes.ORDER_CONFIRMED,
      EventTypes.ORDER_CANCELLED,
      EventTypes.ORDER_SHIPPED,
      EventTypes.ORDER_DELIVERED,
      EventTypes.PAYMENT_SUCCEEDED,
      EventTypes.PAYMENT_FAILED,
      EventTypes.PAYMENT_REFUNDED,
      EventTypes.INVENTORY_LOW_STOCK,
      EventTypes.INVENTORY_OUT_OF_STOCK,
      EventTypes.CUSTOMER_REGISTERED,
      EventTypes.PRODUCT_CREATED,
      EventTypes.PRODUCT_UPDATED,
      EventTypes.SHIPMENT_CREATED,
      EventTypes.SHIPMENT_UPDATED,
    ];

    for (const event of webhookEvents) {
      this.eventBus.onEvent(event, async (data: unknown) => {
        try {
          const eventIds = await this.webhookService.dispatchEvent(event, data as Record<string, unknown>);
          for (const eventId of eventIds) {
            await enqueueWebhookDelivery(eventId);
          }
        } catch (err) {
          logger.error({ err, event }, 'Failed to dispatch webhook event');
        }
      });
    }

    logger.info('Webhook event handlers registered');
  }
}
