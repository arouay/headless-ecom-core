import { z } from 'zod';

export const createIntentSchema = z.object({
  params: z.object({
    orderId: z.string().uuid(),
  }),
  body: z.object({
    provider: z.enum(['stripe', 'paypal']).optional(),
    returnUrl: z.string().url().optional(),
    cancelUrl: z.string().url().optional(),
  }),
});

export const listPaymentsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    status: z.string().optional(),
    provider: z.enum(['stripe', 'paypal']).optional(),
    order_id: z.string().uuid().optional(),
    date_from: z.string().optional(),
    date_to: z.string().optional(),
  }),
});

export const getPaymentSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});
