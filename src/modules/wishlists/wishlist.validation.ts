import { z } from 'zod';

export const createWishlistSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200).optional(),
  }),
});

export const wishlistIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const addWishlistItemSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    product_id: z.string().uuid(),
    variant_id: z.string().uuid().optional(),
  }),
});

export const removeWishlistItemSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    itemId: z.string().uuid(),
  }),
});

export type CreateWishlistInput = z.infer<typeof createWishlistSchema>['body'];
export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>['body'];
