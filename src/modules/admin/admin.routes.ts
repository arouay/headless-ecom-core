import { Router } from 'express';
import { container } from '../../container';
import { AdminController } from './admin.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { authorize } from '../../shared/middleware/authorize';
import {
  createAdminSchema,
  updateAdminSchema,
  adminIdParamSchema,
  adminListQuerySchema,
} from './admin.validation';

const ctrl = container.resolve(AdminController);

const router = Router();

// Only super_admin can manage admin users
router.use(authorize('super_admin'));

router.get(
  '/',
  validate(adminListQuerySchema),
  asyncHandler(ctrl.getAll)
);

router.get(
  '/:id',
  validate(adminIdParamSchema),
  asyncHandler(ctrl.getById)
);

router.post(
  '/',
  validate(createAdminSchema),
  asyncHandler(ctrl.create)
);

router.patch(
  '/:id',
  validate(updateAdminSchema),
  asyncHandler(ctrl.update)
);

router.delete(
  '/:id',
  validate(adminIdParamSchema),
  asyncHandler(ctrl.delete)
);

export { router as adminUserRoutes };
