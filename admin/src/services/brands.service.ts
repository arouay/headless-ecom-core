import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Brand, CreateBrandInput, UpdateBrandInput } from '@/types/brand';

export const brandsService = {
  list: () =>
    api.get<ApiResponse<Brand[]>>('/brands').then((r) => r.data.data),

  create: (data: CreateBrandInput) =>
    api.post<ApiResponse<Brand>>('/brands', data).then((r) => r.data.data),

  update: (id: string, data: UpdateBrandInput) =>
    api.patch<ApiResponse<Brand>>(`/brands/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/brands/${id}`),
};
