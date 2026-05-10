import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Announcement, CreateAnnouncementInput, UpdateAnnouncementInput } from '@/types/announcement';

export const announcementsService = {
  list: () =>
    api.get<ApiResponse<Announcement[]>>('/announcements').then((r) => r.data.data),

  create: (data: CreateAnnouncementInput) =>
    api.post<ApiResponse<Announcement>>('/announcements', data).then((r) => r.data.data),

  update: (id: string, data: UpdateAnnouncementInput) =>
    api.patch<ApiResponse<Announcement>>(`/announcements/${id}`, data).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/announcements/${id}`),
};
