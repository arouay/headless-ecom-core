import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@/types/category';

export const categoriesService = {
  list: () =>
    api.get<ApiResponse<Category[]>>('/categories').then((r) => r.data.data),

  create: (data: CreateCategoryInput) =>
    api.post<ApiResponse<Category>>('/categories', data).then((r) => r.data.data),

  update: (id: string, data: UpdateCategoryInput) =>
    api.patch<ApiResponse<Category>>(`/categories/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/categories/${id}`),
};
