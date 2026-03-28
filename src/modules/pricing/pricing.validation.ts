import { z } from 'zod';

// --- Pricebooks ---
export const createPricebookSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    priority: z.number().int().min(0).default(0),
    is_active: z.boolean().optional().default(true),
    is_default: z.boolean().optional().default(false),
  }),
});

export const updatePricebookSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
    priority: z.number().int().min(0).optional(),
    is_active: z.boolean().optional(),
    is_default: z.boolean().optional(),
  }),
});

export const deletePricebookSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const getPricebookSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const listPricebooksSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

// --- Entries ---
export const createEntrySchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    variant_id: z.string().uuid(),
    price: z.number().min(0),
    compare_at_price: z.number().min(0).nullable().optional(),
    min_quantity: z.number().int().min(1).default(1),
    start_date: z.string().nullable().optional(),
    end_date: z.string().nullable().optional(),
  }),
});

export const updateEntrySchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    entryId: z.string().uuid(),
  }),
  body: z.object({
    price: z.number().min(0).optional(),
    compare_at_price: z.number().min(0).nullable().optional(),
    min_quantity: z.number().int().min(1).optional(),
    start_date: z.string().nullable().optional(),
    end_date: z.string().nullable().optional(),
  }),
});

export const deleteEntrySchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    entryId: z.string().uuid(),
  }),
});

export const listEntriesSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
