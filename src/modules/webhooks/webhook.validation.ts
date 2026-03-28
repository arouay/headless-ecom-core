import { z } from 'zod';

export const createEndpointSchema = z.object({
  body: z.object({
    url: z.string().url('Invalid URL'),
    events: z.array(z.string().min(1)).min(1, 'At least one event type is required'),
    description: z.string().max(500).optional(),
    is_active: z.boolean().default(true),
  }),
});

export const updateEndpointSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    url: z.string().url('Invalid URL').optional(),
    events: z.array(z.string().min(1)).min(1).optional(),
    description: z.string().max(500).optional().nullable(),
    is_active: z.boolean().optional(),
  }),
});

export const endpointIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const listEventsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

export type CreateEndpointInput = z.infer<typeof createEndpointSchema>['body'];
export type UpdateEndpointInput = z.infer<typeof updateEndpointSchema>['body'];
