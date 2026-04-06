import { z } from 'zod';

const languageSchema = z.object({
  language_code: z.string().min(2).max(5),
  is_default: z.boolean(),
});

export const createMarketSchema = z.object({
  body: z.object({
    code: z.string().min(2).max(5),
    name: z.string().min(1).max(100),
    country_code: z.string().length(2),
    currency_code: z.string().length(3),
    is_default: z.boolean().optional(),
    is_active: z.boolean().optional(),
    languages: z.array(languageSchema).min(1),
  }),
});

export const updateMarketSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    code: z.string().min(2).max(5).optional(),
    name: z.string().min(1).max(100).optional(),
    country_code: z.string().length(2).optional(),
    currency_code: z.string().length(3).optional(),
    is_default: z.boolean().optional(),
    is_active: z.boolean().optional(),
    languages: z.array(languageSchema).min(1).optional(),
  }),
});

export const deleteMarketSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});
