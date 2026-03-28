import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { DashboardStats } from '@/types/dashboard';

export const dashboardService = {
  getStats: () =>
    api.get<ApiResponse<DashboardStats>>('/dashboard').then((r) => r.data.data),
};
