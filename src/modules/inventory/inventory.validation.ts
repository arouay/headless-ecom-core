import { z } from 'zod';

// --- Locations ---
export const createLocationSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    address: z.string().max(255).optional(),
    city: z.string().max(100).optional(),
    country: z.string().length(2).optional(),
    is_active: z.boolean().optional().default(true),
  }),
});

export const updateLocationSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    address: z.string().max(255).nullable().optional(),
    city: z.string().max(100).nullable().optional(),
    country: z.string().length(2).nullable().optional(),
    is_active: z.boolean().optional(),
  }),
});

// --- Items ---
export const createItemSchema = z.object({
  body: z.object({
    variant_id: z.string().uuid(),
    location_id: z.string().uuid(),
    quantity: z.number().int().min(0).default(0),
    reserved: z.number().int().min(0).optional(),
    low_stock_threshold: z.number().int().min(0).optional(),
  }),
});

export const listItemsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    variant_id: z.string().uuid().optional(),
    location_id: z.string().uuid().optional(),
    low_stock: z.enum(['true', 'false']).optional(),
  }),
});

export const updateItemSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    quantity: z.number().int().min(0).optional(),
    reserved: z.number().int().min(0).optional(),
    low_stock_threshold: z.number().int().min(0).optional(),
  }),
});

export const adjustStockSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    delta: z.number().int(),
    reason: z.string().max(255).optional(),
  }),
});
