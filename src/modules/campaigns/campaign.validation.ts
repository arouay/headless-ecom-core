import { z } from 'zod';

export const createCampaignSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    description: z.string().max(2000).optional(),
    banner_image_url: z.string().url().optional(),
    is_active: z.boolean().optional().default(true),
    starts_at: z.string().datetime(),
    ends_at: z.string().datetime().optional(),
    sort_order: z.number().int().min(0).optional().default(0),
  }),
});

export const updateCampaignSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(255).optional(),
    slug: z.string().min(1).max(255).optional(),
    description: z.string().max(2000).optional(),
    banner_image_url: z.string().url().nullable().optional(),
    is_active: z.boolean().optional(),
    starts_at: z.string().datetime().optional(),
    ends_at: z.string().datetime().nullable().optional(),
    sort_order: z.number().int().min(0).optional(),
  }),
});

export const campaignIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const campaignSlugSchema = z.object({
  params: z.object({
    slug: z.string().min(1).max(255),
  }),
});

export const campaignListSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    is_active: z.enum(['true', 'false']).optional(),
    q: z.string().optional(),
  }),
});

export const addProductSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    product_id: z.string().uuid(),
    sort_order: z.number().int().min(0).optional().default(0),
  }),
});

export const removeProductSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    productId: z.string().uuid(),
  }),
});

// --- Inferred types ---
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>['body'];
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>['body'];
export type AddProductInput = z.infer<typeof addProductSchema>['body'];
