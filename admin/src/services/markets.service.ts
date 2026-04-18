import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Market,
  TaxRate,
  CreateMarketInput,
  UpdateMarketInput,
  CreateTaxRateInput,
  UpdateTaxRateInput,
} from '@/types/market';

export const marketsService = {
  list: () =>
    api.get<ApiResponse<Market[]>>('/markets').then((r) => r.data.data),

  create: (data: CreateMarketInput) =>
    api.post<ApiResponse<Market>>('/markets', data).then((r) => r.data.data),

  update: (id: string, data: UpdateMarketInput) =>
    api.patch<ApiResponse<Market>>(`/markets/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/markets/${id}`),

  // Tax rates
  listTaxRates: (marketId: string) =>
    api.get<ApiResponse<TaxRate[]>>(`/markets/${marketId}/tax-rates`).then((r) => r.data.data),

  createTaxRate: (marketId: string, data: CreateTaxRateInput) =>
    api.post<ApiResponse<TaxRate>>(`/markets/${marketId}/tax-rates`, data).then((r) => r.data.data),

  updateTaxRate: (id: string, data: UpdateTaxRateInput) =>
    api.patch<ApiResponse<TaxRate>>(`/markets/tax-rates/${id}`, data).then((r) => r.data.data),

  deleteTaxRate: (id: string) =>
    api.delete(`/markets/tax-rates/${id}`),
};
