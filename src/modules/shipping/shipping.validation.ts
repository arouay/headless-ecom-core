import { z } from 'zod';

// --- Zones ---
export const createZoneSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    countries: z.array(z.string().length(2)).min(1),
    is_active: z.boolean().optional().default(true),
  }),
});

export const updateZoneSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    countries: z.array(z.string().length(2)).min(1).optional(),
    is_active: z.boolean().optional(),
  }),
});

// --- Rates ---
export const createRateSchema = z.object({
  params: z.object({
    zoneId: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(100),
    min_weight_grams: z.number().int().min(0),
    max_weight_grams: z.number().int().min(1),
    price: z.number().min(0),
    estimated_days_min: z.number().int().min(1),
    estimated_days_max: z.number().int().min(1),
    is_active: z.boolean().optional().default(true),
  }),
});

export const updateRateSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    min_weight_grams: z.number().int().min(0).optional(),
    max_weight_grams: z.number().int().min(1).optional(),
    price: z.number().min(0).optional(),
    estimated_days_min: z.number().int().min(1).optional(),
    estimated_days_max: z.number().int().min(1).optional(),
    is_active: z.boolean().optional(),
  }),
});

export const deleteRateSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const getRatesByZoneSchema = z.object({
  params: z.object({
    zoneId: z.string().uuid(),
  }),
});

// --- Shipments ---
export const createShipmentSchema = z.object({
  body: z.object({
    order_id: z.string().uuid(),
    carrier: z.string().min(1).max(50),
    tracking_number: z.string().max(100).optional(),
    shipping_rate_id: z.string().uuid().optional(),
    estimated_delivery: z.string().optional(),
  }),
});

export const updateShipmentSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    carrier: z.string().min(1).max(50).optional(),
    tracking_number: z.string().max(100).optional(),
    status: z
      .enum([
        'pending',
        'label_created',
        'picked_up',
        'in_transit',
        'out_for_delivery',
        'delivered',
        'returned',
        'failed',
      ])
      .optional(),
    label_url: z.string().url().optional(),
    estimated_delivery: z.string().optional(),
  }),
});

export const listShipmentsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    status: z.string().optional(),
    order_id: z.string().uuid().optional(),
    carrier: z.string().optional(),
  }),
});

// --- Storefront ---
export const calculateRatesSchema = z.object({
  query: z.object({
    country: z.string().length(2),
    weight: z.string(),
  }),
});

export const getTrackingSchema = z.object({
  params: z.object({
    trackingNumber: z.string().min(1),
  }),
});
