import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsService } from '@/services/notifications.service';
import type { CreateTemplateInput, UpdateTemplateInput } from '@/types/notification';

export function useNotificationTemplates() {
  return useQuery({ queryKey: ['notification-templates'], queryFn: notificationsService.listTemplates });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTemplateInput) => notificationsService.createTemplate(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification-templates'] }),
  });
}

export function useUpdateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTemplateInput }) => notificationsService.updateTemplate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification-templates'] }),
  });
}

export function useNotifications(params?: { page?: number; limit?: number }) {
  return useQuery({ queryKey: ['notifications', params], queryFn: () => notificationsService.listNotifications(params) });
}
