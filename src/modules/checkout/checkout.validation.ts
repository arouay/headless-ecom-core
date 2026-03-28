import { z } from 'zod';

export const checkoutSchema = z.object({
  body: z.object({
    cart_id: z.string().uuid(),
    shipping_address_id: z.string().uuid(),
    billing_address_id: z.string().uuid(),
    shipping_rate_id: z.string().uuid(),
    payment_provider: z.string().min(1).max(50),
    customer_email: z.string().email(),
    customer_phone: z.string().max(30).optional(),
  }),
});

export const shippingRatesSchema = z.object({
  body: z.object({
    country_code: z.string().length(2),
    weight_grams: z.number().int().min(0),
  }),
});
