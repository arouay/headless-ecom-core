import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pricingService } from '@/services/pricing.service';
import type { CreatePricebookInput, UpdatePricebookInput, CreatePricebookEntryInput, UpdatePricebookEntryInput } from '@/types/pricing';

export function usePricebooks() {
  return useQuery({ queryKey: ['pricebooks'], queryFn: pricingService.listPricebooks });
}

export function useCreatePricebook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePricebookInput) => pricingService.createPricebook(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pricebooks'] }),
  });
}

export function useUpdatePricebook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePricebookInput }) => pricingService.updatePricebook(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pricebooks'] }),
  });
}

export function useDeletePricebook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pricingService.deletePricebook(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pricebooks'] }),
  });
}

export function usePricebookEntries(pricebookId: string) {
  return useQuery({
    queryKey: ['pricebook-entries', pricebookId],
    queryFn: () => pricingService.listEntries(pricebookId),
    enabled: !!pricebookId,
  });
}

export function useCreateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pricebookId, data }: { pricebookId: string; data: CreatePricebookEntryInput }) =>
      pricingService.createEntry(pricebookId, data),
    onSuccess: (_, { pricebookId }) => qc.invalidateQueries({ queryKey: ['pricebook-entries', pricebookId] }),
  });
}

export function useUpdateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pricebookId, entryId, data }: { pricebookId: string; entryId: string; data: UpdatePricebookEntryInput }) =>
      pricingService.updateEntry(pricebookId, entryId, data),
    onSuccess: (_, { pricebookId }) => qc.invalidateQueries({ queryKey: ['pricebook-entries', pricebookId] }),
  });
}

export function useDeleteEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pricebookId, entryId }: { pricebookId: string; entryId: string }) =>
      pricingService.deleteEntry(pricebookId, entryId),
    onSuccess: (_, { pricebookId }) => qc.invalidateQueries({ queryKey: ['pricebook-entries', pricebookId] }),
  });
}
