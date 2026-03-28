import { z } from 'zod';

export const createCartSchema = z.object({
  body: z.object({}).optional(),
});

export const addItemSchema = z.object({
  body: z.object({
    variant_id: z.string().uuid(),
    quantity: z.number().int().min(1).max(999),
  }),
});

export const updateItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid(),
  }),
  body: z.object({
    quantity: z.number().int().min(1).max(999),
  }),
});

export const removeItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid(),
  }),
});

export const applyCouponSchema = z.object({
  body: z.object({
    code: z.string().min(1).max(100).trim(),
  }),
});
