import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Order, UpdateOrderStatusInput, RefundOrderInput, OrderSearchParams } from '@/types/order';

export const ordersService = {
  list: (params?: OrderSearchParams) =>
    api.get<PaginatedResponse<Order>>('/orders', { params }).then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<Order>>(`/orders/${id}`).then((r) => r.data.data),

  updateStatus: (id: string, data: UpdateOrderStatusInput) =>
    api.patch<ApiResponse<Order>>(`/orders/${id}/status`, data).then((r) => r.data.data),

  refund: (id: string, data: RefundOrderInput) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/refund`, data).then((r) => r.data.data),
};
