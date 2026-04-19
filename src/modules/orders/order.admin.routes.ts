import { Router } from 'express';
import { container } from '../../container';
import { OrderController } from './order.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import { adminListOrdersQuerySchema, getOrderSchema, updateStatusSchema, refundOrderSchema } from './order.validation';

const ctrl = container.resolve(OrderController);
const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// GET / — list all orders (admin)
router.get(
  '/',
  validate(adminListOrdersQuerySchema),
  asyncHandler((req, res) => ctrl.listAllOrders(req, res)),
);

// GET /:id — get order by id (admin)
router.get(
  '/:id',
  validate(getOrderSchema),
  asyncHandler((req, res) => ctrl.getOrder(req, res)),
);

// GET /:id/invoice — download invoice PDF (admin)
router.get(
  '/:id/invoice',
  validate(getOrderSchema),
  asyncHandler((req, res) => ctrl.downloadInvoiceAdmin(req, res)),
);

// PATCH /:id/status — update order status
router.patch(
  '/:id/status',
  validate(updateStatusSchema),
  asyncHandler((req, res) => ctrl.updateOrderStatus(req, res)),
);

// POST /:id/refund — refund order
router.post(
  '/:id/refund',
  validate(refundOrderSchema),
  asyncHandler((req, res) => ctrl.refundOrder(req, res)),
);

export { router as orderAdminRoutes };
