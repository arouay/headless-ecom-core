import api from '@/lib/axios';
import type { ApiResponse, } from '@/types/api';
import type { AuthResponse, LoginRequest } from '@/types/auth';

export const authService = {
  login: (data: LoginRequest) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data).then((r) => r.data.data),

  refresh: (refreshToken: string) =>
    api.post<ApiResponse<AuthResponse>>('/auth/refresh', { refresh_token: refreshToken }).then((r) => r.data.data),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refresh_token: refreshToken }),
};
