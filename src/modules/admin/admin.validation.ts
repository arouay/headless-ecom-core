import { z } from 'zod';

export const createAdminSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain at least one uppercase letter, one lowercase letter, and one digit'
      ),
    first_name: z.string().min(1, 'First name is required').max(100),
    last_name: z.string().min(1, 'Last name is required').max(100),
    role: z.enum(['super_admin', 'admin', 'editor', 'viewer']),
  }),
});

export const updateAdminSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    email: z.string().email().optional(),
    first_name: z.string().min(1).max(100).optional(),
    last_name: z.string().min(1).max(100).optional(),
    role: z.enum(['super_admin', 'admin', 'editor', 'viewer']).optional(),
    is_active: z.boolean().optional(),
    password: z
      .string()
      .min(8)
      .max(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .optional(),
  }),
});

export const adminIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const adminListQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    role: z.enum(['super_admin', 'admin', 'editor', 'viewer']).optional(),
    is_active: z.enum(['true', 'false']).optional(),
  }),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>['body'];
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>['body'];
