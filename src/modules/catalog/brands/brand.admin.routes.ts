import { Router } from 'express';
import { container } from '../../../container';
import { BrandController } from './brand.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { authorize } from '../../../shared/middleware/authorize';
import {
  createBrandSchema,
  updateBrandSchema,
  brandIdParamSchema,
  brandListQuerySchema,
} from './brand.validation';

const ctrl = container.resolve(BrandController);

const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

router.get(
  '/',
  validate(brandListQuerySchema),
  asyncHandler(ctrl.getAll)
);

router.post(
  '/',
  validate(createBrandSchema),
  asyncHandler(ctrl.create)
);

router.patch(
  '/:id',
  validate(updateBrandSchema),
  asyncHandler(ctrl.update)
);

router.delete(
  '/:id',
  validate(brandIdParamSchema),
  asyncHandler(ctrl.delete)
);

export { router as brandAdminRoutes };
