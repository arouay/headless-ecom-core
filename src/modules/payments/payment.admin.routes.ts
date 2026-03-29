import { Router } from 'express';
import { container } from '../../container';
import { PaymentController } from './payment.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import { listPaymentsSchema, getPaymentSchema } from './payment.validation';

const ctrl = container.resolve(PaymentController);
const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// GET / — list all payments
router.get(
  '/',
  validate(listPaymentsSchema),
  asyncHandler((req, res) => ctrl.listAll(req, res)),
);

// GET /:id — get payment by id
router.get(
  '/:id',
  validate(getPaymentSchema),
  asyncHandler((req, res) => ctrl.getById(req, res)),
);

export { router as paymentAdminRoutes };
