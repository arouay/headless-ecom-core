import { z } from 'zod';

export const createAddressSchema = z.object({
  body: z.object({
    type: z.enum(['shipping', 'billing']),
    first_name: z.string().min(1, 'First name is required').max(100),
    last_name: z.string().min(1, 'Last name is required').max(100),
    company: z.string().max(200).optional(),
    address_line1: z.string().min(1, 'Address line 1 is required').max(500),
    address_line2: z.string().max(500).optional(),
    city: z.string().min(1, 'City is required').max(200),
    province: z.string().min(1, 'Province is required').max(200),
    postal_code: z.string().min(1, 'Postal code is required').max(20),
    country_code: z.string().length(2).default('MA'),
    phone: z.string().max(30).optional(),
    is_default: z.boolean().default(false),
  }),
});

export const updateAddressSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    type: z.enum(['shipping', 'billing']).optional(),
    first_name: z.string().min(1).max(100).optional(),
    last_name: z.string().min(1).max(100).optional(),
    company: z.string().max(200).optional().nullable(),
    address_line1: z.string().min(1).max(500).optional(),
    address_line2: z.string().max(500).optional().nullable(),
    city: z.string().min(1).max(200).optional(),
    province: z.string().min(1).max(200).optional(),
    postal_code: z.string().min(1).max(20).optional(),
    country_code: z.string().length(2).optional(),
    phone: z.string().max(30).optional().nullable(),
    is_default: z.boolean().optional(),
  }),
});

export const addressIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateAddressInput = z.infer<typeof createAddressSchema>['body'];
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>['body'];
