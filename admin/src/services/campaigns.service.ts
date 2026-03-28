import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Campaign, CreateCampaignInput, UpdateCampaignInput, AddCampaignProductInput } from '@/types/campaign';

export const campaignsService = {
  list: () =>
    api.get<ApiResponse<Campaign[]>>('/campaigns').then((r) => r.data.data),

  create: (data: CreateCampaignInput) =>
    api.post<ApiResponse<Campaign>>('/campaigns', data).then((r) => r.data.data),

  update: (id: string, data: UpdateCampaignInput) =>
    api.patch<ApiResponse<Campaign>>(`/campaigns/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/campaigns/${id}`),

  addProduct: (campaignId: string, data: AddCampaignProductInput) =>
    api.post(`/campaigns/${campaignId}/products`, data),

  removeProduct: (campaignId: string, productId: string) =>
    api.delete(`/campaigns/${campaignId}/products/${productId}`),
};
