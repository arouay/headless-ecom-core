import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { promotionsService } from '@/services/promotions.service';
import type { CreatePromotionInput, UpdatePromotionInput, CreateRuleInput, CreateCouponInput, UpdateCouponInput } from '@/types/promotion';

export function usePromotions() {
  return useQuery({ queryKey: ['promotions'], queryFn: promotionsService.list });
}

export function usePromotion(id: string) {
  return useQuery({ queryKey: ['promotions', id], queryFn: () => promotionsService.get(id), enabled: !!id });
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePromotionInput) => promotionsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}

export function useUpdatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePromotionInput }) => promotionsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}

export function useDeletePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => promotionsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}

export function usePromotionRules(promotionId: string) {
  return useQuery({ queryKey: ['promotion-rules', promotionId], queryFn: () => promotionsService.listRules(promotionId), enabled: !!promotionId });
}

export function useCreateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ promotionId, data }: { promotionId: string; data: CreateRuleInput }) => promotionsService.createRule(promotionId, data),
    onSuccess: (_, { promotionId }) => qc.invalidateQueries({ queryKey: ['promotion-rules', promotionId] }),
  });
}

export function useDeleteRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ promotionId, ruleId }: { promotionId: string; ruleId: string }) => promotionsService.deleteRule(promotionId, ruleId),
    onSuccess: (_, { promotionId }) => qc.invalidateQueries({ queryKey: ['promotion-rules', promotionId] }),
  });
}

export function useCoupons() {
  return useQuery({ queryKey: ['coupons'], queryFn: promotionsService.listCoupons });
}

export function useCreateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCouponInput) => promotionsService.createCoupon(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['coupons'] }),
  });
}

export function useUpdateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCouponInput }) => promotionsService.updateCoupon(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['coupons'] }),
  });
}

export function useDeleteCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => promotionsService.deleteCoupon(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['coupons'] }),
  });
}
