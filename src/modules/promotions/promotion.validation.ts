import { z } from 'zod';

// --- Promotion schemas ---

export const createPromotionSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    description: z.string().max(1000).optional(),
    discount_type: z.enum(['percentage_off', 'fixed_amount_off', 'buy_x_get_y', 'free_shipping']),
    target: z.enum(['order', 'line_item', 'shipping']).optional().default('line_item'),
    discount_value: z.number().min(0),
    is_active: z.boolean().optional().default(true),
    starts_at: z.string().date(),
    ends_at: z.string().date().optional(),
    min_purchase_amount: z.number().min(0).optional(),
    max_discount_amount: z.number().min(0).optional(),
    usage_limit: z.number().int().min(0).optional(),
  }),
});

export const updatePromotionSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(255).optional(),
    description: z.string().max(1000).optional(),
    discount_type: z.enum(['percentage_off', 'fixed_amount_off', 'buy_x_get_y', 'free_shipping']).optional(),
    target: z.enum(['order', 'line_item', 'shipping']).optional(),
    discount_value: z.number().min(0).optional(),
    is_active: z.boolean().optional(),
    starts_at: z.string().date().optional(),
    ends_at: z.string().date().nullable().optional(),
    min_purchase_amount: z.number().min(0).nullable().optional(),
    max_discount_amount: z.number().min(0).nullable().optional(),
    usage_limit: z.number().int().min(0).nullable().optional(),
  }),
});

export const promotionIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const adminListPromotionsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    is_active: z.enum(['true', 'false']).optional(),
    type: z.enum(['percentage_off', 'fixed_amount_off', 'buy_x_get_y', 'free_shipping']).optional(),
    q: z.string().optional(),
  }),
});

// --- Rule schemas ---

export const createRuleSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    rule_type: z.string().min(1).max(100),
    field: z.string().min(1).max(100),
    operator: z.string().min(1).max(50),
    value: z.string().min(1).max(500),
  }),
});

export const deleteRuleSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    ruleId: z.string().uuid(),
  }),
});

// --- Coupon schemas ---

export const createCouponSchema = z.object({
  body: z.object({
    code: z
      .string()
      .min(1)
      .max(50)
      .transform((v) => v.toUpperCase()),
    promotion_id: z.string().uuid(),
    max_uses: z.number().int().min(0).optional(),
    max_uses_per_customer: z.number().int().min(0).optional(),
    is_active: z.boolean().optional().default(true),
    expires_at: z.string().datetime().optional(),
  }),
});

export const updateCouponSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    code: z
      .string()
      .min(1)
      .max(50)
      .transform((v) => v.toUpperCase())
      .optional(),
    promotion_id: z.string().uuid().optional(),
    max_uses: z.number().int().min(0).nullable().optional(),
    max_uses_per_customer: z.number().int().min(0).nullable().optional(),
    is_active: z.boolean().optional(),
    expires_at: z.string().datetime().nullable().optional(),
  }),
});

export const couponIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const couponListSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().min(1),
    subtotal: z.number().min(0),
  }),
});

// --- Inferred types ---
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>['body'];
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>['body'];
export type CreateRuleInput = z.infer<typeof createRuleSchema>['body'];
export type CreateCouponInput = z.infer<typeof createCouponSchema>['body'];
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>['body'];
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>['body'];
