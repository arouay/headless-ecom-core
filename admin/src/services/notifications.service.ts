import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { NotificationTemplate, Notification, CreateTemplateInput, UpdateTemplateInput } from '@/types/notification';

export const notificationsService = {
  listTemplates: () =>
    api.get<ApiResponse<NotificationTemplate[]>>('/notifications/templates').then((r) => r.data.data),

  createTemplate: (data: CreateTemplateInput) =>
    api.post<ApiResponse<NotificationTemplate>>('/notifications/templates', data).then((r) => r.data.data),

  updateTemplate: (id: string, data: UpdateTemplateInput) =>
    api.patch<ApiResponse<NotificationTemplate>>(`/notifications/templates/${id}`, data).then((r) => r.data.data),

  listNotifications: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Notification>>('/notifications', { params }).then((r) => r.data),
};
