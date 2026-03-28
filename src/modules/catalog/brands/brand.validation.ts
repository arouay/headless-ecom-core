import { z } from 'zod';

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(200),
    description: z.string().max(2000).optional(),
    logo_url: z.string().url().optional(),

    is_active: z.boolean().default(true),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional().nullable(),
    logo_url: z.string().url().optional().nullable(),

    is_active: z.boolean().optional(),
  }),
});

export const brandListQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    is_active: z.enum(['true', 'false']).optional(),
  }),
});

export const brandSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});

export const brandIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateBrandInput = z.infer<typeof createBrandSchema>['body'];
export type UpdateBrandInput = z.infer<typeof updateBrandSchema>['body'];
