import { injectable, inject } from 'tsyringe';
import { WebhookRepository } from './webhook.repository';
import { UUID, PaginationParams } from '../../shared/types/common';
import { WebhookEndpoint, WebhookEvent } from './webhook.model';
import { CreateEndpointInput, UpdateEndpointInput } from './webhook.validation';
import { NotFoundError } from '../../shared/errors/AppError';

@injectable()
export class WebhookService {
  constructor(@inject(WebhookRepository) private repo: WebhookRepository) {}

  async listEndpoints(): Promise<WebhookEndpoint[]> {
    return this.repo.findAll();
  }

  async getEndpoint(id: UUID): Promise<WebhookEndpoint> {
    const endpoint = await this.repo.findById(id);
    if (!endpoint) {
      throw new NotFoundError('Webhook endpoint', id);
    }
    return endpoint;
  }

  async createEndpoint(data: CreateEndpointInput): Promise<WebhookEndpoint> {
    return this.repo.create(data);
  }

  async updateEndpoint(id: UUID, data: UpdateEndpointInput): Promise<WebhookEndpoint> {
    const endpoint = await this.repo.findById(id);
    if (!endpoint) {
      throw new NotFoundError('Webhook endpoint', id);
    }
    const updated = await this.repo.update(id, data);
    return updated!;
  }

  async deleteEndpoint(id: UUID): Promise<void> {
    const endpoint = await this.repo.findById(id);
    if (!endpoint) {
      throw new NotFoundError('Webhook endpoint', id);
    }
    await this.repo.delete(id);
  }

  async dispatchEvent(
    eventType: string,
    payload: Record<string, unknown>
  ): Promise<UUID[]> {
    const endpoints = await this.repo.findActiveByEvent(eventType);
    const eventIds: UUID[] = [];

    for (const endpoint of endpoints) {
      const event = await this.repo.createEvent({
        endpoint_id: endpoint.id,
        event_type: eventType,
        payload,
      });
      eventIds.push(event.id);
    }

    return eventIds;
  }

  async getEvents(
    endpointId: UUID,
    pagination: PaginationParams
  ): Promise<{ data: WebhookEvent[]; total: number }> {
    const endpoint = await this.repo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError('Webhook endpoint', endpointId);
    }
    return this.repo.findEventsByEndpointId(endpointId, pagination);
  }

  async testEndpoint(endpointId: UUID): Promise<WebhookEvent> {
    const endpoint = await this.repo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError('Webhook endpoint', endpointId);
    }

    const testPayload = {
      type: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: { message: 'This is a test webhook event' },
    };

    const event = await this.repo.createEvent({
      endpoint_id: endpointId,
      event_type: 'webhook.test',
      payload: testPayload,
    });

    return event;
  }

  async markDelivered(
    eventId: UUID,
    responseStatus: number,
    responseBody: string
  ): Promise<void> {
    await this.repo.updateEventStatus(eventId, 'delivered', responseStatus, responseBody);
  }

  async markFailed(
    eventId: UUID,
    responseStatus: number | null,
    responseBody: string | null,
    nextRetryAt: Date | null
  ): Promise<void> {
    await this.repo.updateEventStatus(eventId, 'failed', responseStatus, responseBody, nextRetryAt);
  }
}
