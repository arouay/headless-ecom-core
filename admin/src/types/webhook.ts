export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  secret: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebhookEvent {
  id: string;
  endpoint_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  status: string;
  attempts: number;
  last_attempt_at?: string;
  created_at: string;
}

export interface CreateWebhookInput {
  url: string;
  events: string[];
  is_active?: boolean;
}

export interface UpdateWebhookInput extends Partial<CreateWebhookInput> {}
