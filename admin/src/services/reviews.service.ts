import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Review, ModerateReviewInput, ReviewSearchParams } from '@/types/review';

export const reviewsService = {
  list: (params?: ReviewSearchParams) =>
    api.get<PaginatedResponse<Review>>('/reviews', { params }).then((r) => r.data),

  moderate: (id: string, data: ModerateReviewInput) =>
    api.patch<ApiResponse<Review>>(`/reviews/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/reviews/${id}`),
};
