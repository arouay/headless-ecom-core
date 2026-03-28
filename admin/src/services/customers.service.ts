import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Customer, UpdateCustomerInput, CustomerSearchParams } from '@/types/customer';

export const customersService = {
  list: (params?: CustomerSearchParams) =>
    api.get<PaginatedResponse<Customer>>('/customers', { params }).then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<Customer>>(`/customers/${id}`).then((r) => r.data.data),

  update: (id: string, data: UpdateCustomerInput) =>
    api.patch<ApiResponse<Customer>>(`/customers/${id}`, data).then((r) => r.data.data),
};
