import { Router } from 'express';
import { container } from '../../container';
import { CheckoutController } from './checkout.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import { checkoutSchema, shippingRatesSchema } from './checkout.validation';

const ctrl = container.resolve(CheckoutController);
const router = Router();

router.use(authenticateCustomer);

// POST /shipping-rates — calculate shipping rates
router.post(
  '/shipping-rates',
  validate(shippingRatesSchema),
  asyncHandler((req, res) => ctrl.getShippingRates(req, res)),
);

// POST / — place order
router.post(
  '/',
  validate(checkoutSchema),
  asyncHandler((req, res) => ctrl.checkout(req, res)),
);

export { router as checkoutRoutes };
