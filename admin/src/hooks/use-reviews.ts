import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsService } from '@/services/reviews.service';
import type { ModerateReviewInput, ReviewSearchParams } from '@/types/review';

export function useReviews(params?: ReviewSearchParams) {
  return useQuery({ queryKey: ['reviews', params], queryFn: () => reviewsService.list(params) });
}

export function useModerateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ModerateReviewInput }) => reviewsService.moderate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}

export function useDeleteReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reviewsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}
