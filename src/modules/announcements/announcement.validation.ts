import { z } from 'zod';

export const createAnnouncementSchema = z.object({
  body: z.object({
    message: z.string().min(1).max(500),
    is_active: z.boolean().optional(),
    market_id: z.string().uuid().nullable().optional(),
    language_code: z.string().min(2).max(5).nullable().optional(),
    display_order: z.number().int().min(0).optional(),
    cycle_interval_ms: z.number().int().min(1000).max(60000).optional(),
  }),
});

export const updateAnnouncementSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    message: z.string().min(1).max(500).optional(),
    is_active: z.boolean().optional(),
    market_id: z.string().uuid().nullable().optional(),
    language_code: z.string().min(2).max(5).nullable().optional(),
    display_order: z.number().int().min(0).optional(),
    cycle_interval_ms: z.number().int().min(1000).max(60000).optional(),
  }),
});

export const deleteAnnouncementSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>['body'];
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>['body'];
