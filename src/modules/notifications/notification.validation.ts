import { z } from 'zod';

export const createTemplateSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(200),
    subject: z.string().min(1, 'Subject is required').max(500),
    body: z.string().min(1, 'Body is required').max(10000),
    channel: z.enum(['email', 'sms']),
  }),
});

export const updateTemplateSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    subject: z.string().min(1).max(500).optional(),
    body: z.string().min(1).max(10000).optional(),
    channel: z.enum(['email', 'sms']).optional(),
  }),
});

export const templateIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const listNotificationsSchema = z.object({
  query: z.object({
    customer_id: z.string().uuid().optional(),
    status: z.enum(['pending', 'sent', 'failed']).optional(),
    channel: z.enum(['email', 'sms']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>['body'];
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>['body'];
