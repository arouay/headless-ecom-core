import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { webhooksService } from '@/services/webhooks.service';
import type { CreateWebhookInput, UpdateWebhookInput } from '@/types/webhook';

export function useWebhooks() {
  return useQuery({ queryKey: ['webhooks'], queryFn: webhooksService.list });
}

export function useCreateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateWebhookInput) => webhooksService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhooks'] }),
  });
}

export function useUpdateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWebhookInput }) => webhooksService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhooks'] }),
  });
}

export function useDeleteWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => webhooksService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhooks'] }),
  });
}

export function useWebhookEvents(id: string) {
  return useQuery({ queryKey: ['webhook-events', id], queryFn: () => webhooksService.listEvents(id), enabled: !!id });
}

export function useTestWebhook() {
  return useMutation({ mutationFn: (id: string) => webhooksService.test(id) });
}
