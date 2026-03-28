import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Pricebook, PricebookEntry, CreatePricebookInput, UpdatePricebookInput, CreatePricebookEntryInput, UpdatePricebookEntryInput } from '@/types/pricing';

export const pricingService = {
  listPricebooks: () =>
    api.get<ApiResponse<Pricebook[]>>('/pricebooks').then((r) => r.data.data),

  createPricebook: (data: CreatePricebookInput) =>
    api.post<ApiResponse<Pricebook>>('/pricebooks', data).then((r) => r.data.data),

  updatePricebook: (id: string, data: UpdatePricebookInput) =>
    api.patch<ApiResponse<Pricebook>>(`/pricebooks/${id}`, data).then((r) => r.data.data),

  deletePricebook: (id: string) =>
    api.delete(`/pricebooks/${id}`),

  listEntries: (pricebookId: string) =>
    api.get<ApiResponse<PricebookEntry[]>>(`/pricebooks/${pricebookId}/entries`).then((r) => r.data.data),

  createEntry: (pricebookId: string, data: CreatePricebookEntryInput) =>
    api.post<ApiResponse<PricebookEntry>>(`/pricebooks/${pricebookId}/entries`, data).then((r) => r.data.data),

  updateEntry: (pricebookId: string, entryId: string, data: UpdatePricebookEntryInput) =>
    api.patch<ApiResponse<PricebookEntry>>(`/pricebooks/${pricebookId}/entries/${entryId}`, data).then((r) => r.data.data),

  deleteEntry: (pricebookId: string, entryId: string) =>
    api.delete(`/pricebooks/${pricebookId}/entries/${entryId}`),
};
