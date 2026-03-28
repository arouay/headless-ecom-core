import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { WebhookEndpoint, WebhookEvent, CreateWebhookInput, UpdateWebhookInput } from '@/types/webhook';

export const webhooksService = {
  list: () =>
    api.get<ApiResponse<WebhookEndpoint[]>>('/webhooks').then((r) => r.data.data),

  create: (data: CreateWebhookInput) =>
    api.post<ApiResponse<WebhookEndpoint>>('/webhooks', data).then((r) => r.data.data),

  update: (id: string, data: UpdateWebhookInput) =>
    api.patch<ApiResponse<WebhookEndpoint>>(`/webhooks/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/webhooks/${id}`),

  listEvents: (id: string) =>
    api.get<ApiResponse<WebhookEvent[]>>(`/webhooks/${id}/events`).then((r) => r.data.data),

  test: (id: string) =>
    api.post(`/webhooks/${id}/test`),
};
