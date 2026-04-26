export interface Promotion {
  id: string;
  name: string;
  description?: string;
  discount_type: 'percentage_off' | 'fixed_amount_off';
  discount_value: number;
  max_discount_amount?: number;
  is_active: boolean;
  starts_at?: string;
  ends_at?: string;
  created_at: string;
  updated_at: string;
  rules?: PromotionRule[];
  coupons?: Coupon[];
}

export interface PromotionRule {
  id: string;
  promotion_id: string;
  rule_type: string;
  value: string;
  created_at: string;
}

export interface Coupon {
  id: string;
  promotion_id: string;
  code: string;
  max_uses?: number;
  current_uses: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePromotionInput {
  name: string;
  description?: string;
  discount_type: 'percentage_off' | 'fixed_amount_off';
  discount_value: number;
  max_discount_amount?: number;
  is_active?: boolean;
  starts_at?: string;
  ends_at?: string;
}

export interface UpdatePromotionInput extends Partial<CreatePromotionInput> {}

export interface CreateRuleInput {
  rule_type: string;
  value: string;
}

export interface CreateCouponInput {
  promotion_id: string;
  code: string;
  max_uses?: number;
}

export interface UpdateCouponInput {
  max_uses?: number;
}
