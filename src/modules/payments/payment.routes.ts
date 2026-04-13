import { Router } from 'express';
import { container } from '../../container';
import { PaymentController } from './payment.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import { createIntentSchema } from './payment.validation';

const router = Router();

const ctrl = () => container.resolve(PaymentController);

// POST /stripe/webhook — Stripe webhook (no auth, raw body)
router.post(
  '/stripe/webhook',
  asyncHandler((req, res) => ctrl().handleStripeWebhook(req, res)),
);

// POST /paypal/webhook — PayPal webhook (no auth)
router.post(
  '/paypal/webhook',
  asyncHandler((req, res) => ctrl().handlePayPalWebhook(req, res)),
);

// POST /:orderId/intent — Create payment intent (authenticated customer)
router.post(
  '/:orderId/intent',
  authenticateCustomer,
  validate(createIntentSchema),
  asyncHandler((req, res) => ctrl().createIntent(req, res)),
);

// POST /:orderId/capture — Capture payment after provider approval (not for stripe because it is on automatic mode)
router.post(
  '/:orderId/capture',
  authenticateCustomer,
  asyncHandler((req, res) => ctrl().capture(req, res)),
);

export { router as paymentWebhookRoutes };
