import { Router } from 'express';
import { container } from '../../container';
import { ShippingController } from './shipping.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { calculateRatesSchema, getTrackingSchema } from './shipping.validation';

const ctrl = container.resolve(ShippingController);
const router = Router();

// GET /rates?country=&weight= — calculate shipping rates
router.get(
  '/rates',
  validate(calculateRatesSchema),
  asyncHandler((req, res) => ctrl.calculateRates(req, res)),
);

// GET /track/:trackingNumber — get tracking info
router.get(
  '/track/:trackingNumber',
  validate(getTrackingSchema),
  asyncHandler((req, res) => ctrl.getTracking(req, res)),
);

export { router as shippingStorefrontRoutes };
