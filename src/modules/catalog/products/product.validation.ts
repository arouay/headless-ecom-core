import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(500),
    description: z.string().max(10000).optional(),
    short_description: z.string().max(500).optional(),
    sku: z.string().max(100).optional(),
    brand_id: z.string().uuid().optional(),
    status: z.enum(['draft', 'active', 'archived']).default('draft'),
    is_featured: z.boolean().default(false),
    meta_title: z.string().max(200).optional(),
    meta_description: z.string().max(500).optional(),
    category_ids: z.array(z.string().uuid()).optional(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(500).optional(),
    description: z.string().max(10000).optional().nullable(),
    short_description: z.string().max(500).optional().nullable(),
    sku: z.string().min(1).max(100).optional(),
    brand_id: z.string().uuid().optional().nullable(),
    status: z.enum(['draft', 'active', 'archived']).optional(),
    is_featured: z.boolean().optional(),
    meta_title: z.string().max(200).optional().nullable(),
    meta_description: z.string().max(500).optional().nullable(),
    category_ids: z.array(z.string().uuid()).optional(),
  }),
});

export const productSearchQuerySchema = z.object({
  query: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    brand: z.string().optional(),
    min_price: z.string().optional(),
    max_price: z.string().optional(),
    sort: z.enum(['price_asc', 'price_desc', 'name_asc', 'name_desc', 'newest', 'oldest', 'featured']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const adminProductListQuerySchema = z.object({
  query: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    brand: z.string().optional(),
    status: z.enum(['draft', 'active', 'archived']).optional(),
    is_featured: z.enum(['true', 'false']).optional(),
    min_price: z.string().optional(),
    max_price: z.string().optional(),
    sort: z.enum(['price_asc', 'price_desc', 'name_asc', 'name_desc', 'newest', 'oldest', 'featured']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const productSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});

export const productIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const createVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1, 'Name is required').max(200),
    sku: z.string().min(1, 'SKU is required').max(100),
    price: z.number().min(0),
    compare_at_price: z.number().min(0).optional(),
    cost_price: z.number().min(0).optional(),
    barcode: z.string().max(100).optional(),
    weight_grams: z.number().int().min(0).optional(),
    is_active: z.boolean().default(true),
    sort_order: z.number().int().min(0).default(0),
  }),
});

export const updateVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    variantId: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    sku: z.string().min(1).max(100).optional(),
    price: z.number().min(0).optional(),
    compare_at_price: z.number().min(0).optional().nullable(),
    cost_price: z.number().min(0).optional().nullable(),
    barcode: z.string().max(100).optional().nullable(),
    weight_grams: z.number().int().min(0).optional().nullable(),
    is_active: z.boolean().optional(),
    sort_order: z.number().int().min(0).optional(),
  }),
});

export const deleteVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    variantId: z.string().uuid(),
  }),
});

export const createImageSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    url: z.string().url('Invalid URL'),
    alt_text: z.string().max(500).optional(),
    sort_order: z.number().int().min(0).default(0),
    is_primary: z.boolean().default(false),
  }),
});

export const updateImageSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    imageId: z.string().uuid(),
  }),
  body: z.object({
    alt_text: z.string().max(500).optional().nullable(),
    sort_order: z.number().int().min(0).optional(),
    is_primary: z.boolean().optional(),
  }),
});

export const deleteImageSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    imageId: z.string().uuid(),
  }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>['body'];
export type UpdateProductInput = z.infer<typeof updateProductSchema>['body'];
export type CreateVariantInput = z.infer<typeof createVariantSchema>['body'];
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>['body'];
export type CreateImageInput = z.infer<typeof createImageSchema>['body'];
export type UpdateImageInput = z.infer<typeof updateImageSchema>['body'];
