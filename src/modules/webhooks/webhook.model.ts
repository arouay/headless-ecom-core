import type { UUID, Timestamps } from '../../shared/types/common';

export interface WebhookEndpoint extends Timestamps {
  id: UUID;
  url: string;
  secret: string;
  events: string[];
  is_active: boolean;
  description: string | null;
}

export interface WebhookEvent extends Timestamps {
  id: UUID;
  endpoint_id: UUID;
  event_type: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'delivered' | 'failed';
  attempts: number;
  response_status: number | null;
  response_body: string | null;
  next_retry_at: Date | null;
}
