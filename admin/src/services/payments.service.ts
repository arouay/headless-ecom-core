import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Payment } from '@/types/payment';

export const paymentsService = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Payment>>('/payments', { params }).then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<Payment>>(`/payments/${id}`).then((r) => r.data.data),
};
