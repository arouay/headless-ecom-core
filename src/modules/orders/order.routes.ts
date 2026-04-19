import { Router } from 'express';
import { container } from '../../container';
import { OrderController } from './order.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import { listOrdersQuerySchema, getOrderSchema, cancelOrderSchema } from './order.validation';

const ctrl = container.resolve(OrderController);
const router = Router();

router.use(authenticateCustomer);

// GET / — list my orders
router.get(
  '/',
  validate(listOrdersQuerySchema),
  asyncHandler((req, res) => ctrl.listMyOrders(req, res)),
);

// GET /:id — get my order
router.get(
  '/:id',
  validate(getOrderSchema),
  asyncHandler((req, res) => ctrl.getMyOrder(req, res)),
);

// GET /:id/invoice — download invoice PDF
router.get(
  '/:id/invoice',
  validate(getOrderSchema),
  asyncHandler((req, res) => ctrl.downloadInvoice(req, res)),
);

// POST /:id/cancel — cancel my order
router.post(
  '/:id/cancel',
  validate(cancelOrderSchema),
  asyncHandler((req, res) => ctrl.cancelMyOrder(req, res)),
);

export { router as orderStorefrontRoutes };
