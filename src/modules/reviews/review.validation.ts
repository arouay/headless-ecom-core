import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    product_id: z.string().uuid(),
    title: z.string().min(1, 'Title is required').max(200),
    body: z.string().min(1, 'Body is required').max(5000),
    rating: z.number().int().min(1).max(5),
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    body: z.string().min(1).max(5000).optional(),
    rating: z.number().int().min(1).max(5).optional(),
  }),
});

export const reviewIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const productReviewsParamSchema = z.object({
  params: z.object({
    productId: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const adminListReviewsSchema = z.object({
  query: z.object({
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
    product_id: z.string().uuid().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export const moderateReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    status: z.enum(['approved', 'rejected']),
  }),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>['body'];
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>['body'];
