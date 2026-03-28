import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { AdminUser } from '@/types/auth';

export interface CreateAdminUserInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: string;
}

export interface UpdateAdminUserInput {
  role?: string;
  is_active?: boolean;
  first_name?: string;
  last_name?: string;
}

export const adminUsersService = {
  list: () =>
    api.get<ApiResponse<AdminUser[]>>('/users').then((r) => r.data.data),

  get: (id: string) =>
    api.get<ApiResponse<AdminUser>>(`/users/${id}`).then((r) => r.data.data),

  create: (data: CreateAdminUserInput) =>
    api.post<ApiResponse<AdminUser>>('/users', data).then((r) => r.data.data),

  update: (id: string, data: UpdateAdminUserInput) =>
    api.patch<ApiResponse<AdminUser>>(`/users/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/users/${id}`),
};
