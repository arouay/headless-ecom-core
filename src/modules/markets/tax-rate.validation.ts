import { z } from 'zod';

export const listTaxRatesSchema = z.object({
  params: z.object({ marketId: z.string().uuid() }),
});

export const createTaxRateSchema = z.object({
  params: z.object({ marketId: z.string().uuid() }),
  body: z.object({
    name: z.string().min(1).max(100),
    rate: z.number().min(0).max(100),
    is_default: z.boolean().optional(),
    is_active: z.boolean().optional(),
  }),
});

export const updateTaxRateSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    rate: z.number().min(0).max(100).optional(),
    is_default: z.boolean().optional(),
    is_active: z.boolean().optional(),
  }),
});

export const deleteTaxRateSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});
