import { Router } from 'express';
import { container } from '../../container';
import { CustomerController } from './customer.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateAdmin } from '../../shared/middleware/authenticate';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  adminListCustomersSchema,
  customerIdSchema,
  adminUpdateCustomerSchema,
} from './customer.validation';

const ctrl = container.resolve(CustomerController);

const router = Router();

router.use(authenticateAdmin);
router.use(authorize('super_admin', 'admin', 'editor'));

// GET / — list/search customers
router.get(
  '/',
  validate(adminListCustomersSchema),
  asyncHandler(ctrl.listCustomers)
);

// GET /:id — get customer with stats
router.get(
  '/:id',
  validate(customerIdSchema),
  asyncHandler(ctrl.adminGetById)
);

// PATCH /:id — admin update customer
router.patch(
  '/:id',
  validate(adminUpdateCustomerSchema),
  asyncHandler(ctrl.adminUpdate)
);

export { router as customerAdminRoutes };
