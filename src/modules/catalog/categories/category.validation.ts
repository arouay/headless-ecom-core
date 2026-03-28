import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(200),
    description: z.string().max(2000).optional(),
    image_url: z.string().url().optional(),
    parent_id: z.string().uuid().optional(),
    sort_order: z.number().int().min(0).default(0),
    is_active: z.boolean().default(true),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional().nullable(),
    image_url: z.string().url().optional().nullable(),
    parent_id: z.string().uuid().optional().nullable(),
    sort_order: z.number().int().min(0).optional(),
    is_active: z.boolean().optional(),
  }),
});

export const categoryListQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    parent_id: z.string().uuid().optional(),
    is_active: z.enum(['true', 'false']).optional(),
  }),
});

export const categorySlugParamSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});

export const categoryIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const categoryProductsQuerySchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>['body'];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>['body'];
