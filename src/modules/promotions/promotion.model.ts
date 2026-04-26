import type { UUID, Timestamps } from '../../shared/types/common';

export type PromotionType = 'percentage_off' | 'fixed_amount_off' | 'buy_x_get_y' | 'free_shipping';

export type PromotionTarget = 'order' | 'line_item' | 'shipping';

export interface Promotion extends Timestamps {
  id: UUID;
  name: string;
  description?: string;
  discount_type: PromotionType;
  target: PromotionTarget;
  discount_value: number;
  is_active: boolean;
  starts_at: Date;
  ends_at?: Date;
  min_purchase_amount?: number;
  max_discount_amount?: number;
  usage_limit?: number;
  usage_count: number;
}

export interface PromotionRule extends Timestamps {
  id: UUID;
  promotion_id: UUID;
  rule_type: string;
  field: string;
  operator: string;
  value: string;
}

export interface Coupon extends Timestamps {
  id: UUID;
  code: string;
  promotion_id: UUID;
  max_uses?: number;
  max_uses_per_customer?: number;
  current_uses: number;
  is_active: boolean;
  expires_at?: Date;
}

export interface CouponUsage {
  id: UUID;
  coupon_id: UUID;
  customer_id: UUID;
  order_id?: UUID;
  used_at: Date;
}

export interface CouponValidationResult {
  valid: boolean;
  promotion: Promotion;
  coupon: Coupon;
  discount_amount: number;
  free_shipping: boolean;
}
