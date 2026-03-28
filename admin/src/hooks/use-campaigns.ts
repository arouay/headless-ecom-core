import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsService } from '@/services/campaigns.service';
import type { CreateCampaignInput, UpdateCampaignInput, AddCampaignProductInput } from '@/types/campaign';

export function useCampaigns() {
  return useQuery({ queryKey: ['campaigns'], queryFn: campaignsService.list });
}

export function useCreateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCampaignInput) => campaignsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });
}

export function useUpdateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCampaignInput }) => campaignsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });
}

export function useDeleteCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => campaignsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });
}

export function useAddCampaignProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ campaignId, data }: { campaignId: string; data: AddCampaignProductInput }) =>
      campaignsService.addProduct(campaignId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });
}

export function useRemoveCampaignProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ campaignId, productId }: { campaignId: string; productId: string }) =>
      campaignsService.removeProduct(campaignId, productId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });
}
