import { Router } from 'express';
import { container } from '../../container';
import { CustomerController } from './customer.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import { updateProfileSchema, changePasswordSchema } from './customer.validation';

const ctrl = container.resolve(CustomerController);

const router = Router();

router.use(authenticateCustomer);

// GET / — get my profile
router.get('/', asyncHandler(ctrl.getProfile));

// PATCH / — update my profile
router.patch(
  '/',
  validate(updateProfileSchema),
  asyncHandler(ctrl.updateProfile)
);

// PATCH /password — change password
router.patch(
  '/password',
  validate(changePasswordSchema),
  asyncHandler(ctrl.changePassword)
);

export { router as customerStorefrontRoutes };
