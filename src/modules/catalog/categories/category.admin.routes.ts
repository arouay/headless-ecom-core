import { Router } from 'express';
import { container } from '../../../container';
import { CategoryController } from './category.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { authorize } from '../../../shared/middleware/authorize';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
  categoryListQuerySchema,
} from './category.validation';

const ctrl = container.resolve(CategoryController);

const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

router.get(
  '/',
  validate(categoryListQuerySchema),
  asyncHandler(ctrl.getAll)
);

router.post(
  '/',
  validate(createCategorySchema),
  asyncHandler(ctrl.create)
);

router.patch(
  '/:id',
  validate(updateCategorySchema),
  asyncHandler(ctrl.update)
);

router.delete(
  '/:id',
  validate(categoryIdParamSchema),
  asyncHandler(ctrl.delete)
);

export { router as categoryAdminRoutes };
