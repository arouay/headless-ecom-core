import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Promotion, Coupon, PromotionRule, CreatePromotionInput, UpdatePromotionInput, CreateRuleInput, CreateCouponInput, UpdateCouponInput } from '@/types/promotion';

export const promotionsService = {
  list: () =>
    api.get<ApiResponse<Promotion[]>>('/promotions').then((r) => r.data.data),

  get: (id: string) =>
    api.get<ApiResponse<Promotion>>(`/promotions/${id}`).then((r) => r.data.data),

  create: (data: CreatePromotionInput) =>
    api.post<ApiResponse<Promotion>>('/promotions', data).then((r) => r.data.data),

  update: (id: string, data: UpdatePromotionInput) =>
    api.patch<ApiResponse<Promotion>>(`/promotions/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/promotions/${id}`),

  // Rules
  listRules: (promotionId: string) =>
    api.get<ApiResponse<PromotionRule[]>>(`/promotions/${promotionId}/rules`).then((r) => r.data.data),

  createRule: (promotionId: string, data: CreateRuleInput) =>
    api.post<ApiResponse<PromotionRule>>(`/promotions/${promotionId}/rules`, data).then((r) => r.data.data),

  deleteRule: (promotionId: string, ruleId: string) =>
    api.delete(`/promotions/${promotionId}/rules/${ruleId}`),

  // Coupons
  listCoupons: () =>
    api.get<ApiResponse<Coupon[]>>('/promotions/coupons').then((r) => r.data.data),

  createCoupon: (data: CreateCouponInput) =>
    api.post<ApiResponse<Coupon>>('/promotions/coupons', data).then((r) => r.data.data),

  updateCoupon: (id: string, data: UpdateCouponInput) =>
    api.patch<ApiResponse<Coupon>>(`/promotions/coupons/${id}`, data).then((r) => r.data.data),

  deleteCoupon: (id: string) =>
    api.delete(`/promotions/coupons/${id}`),
};
