import { Router } from 'express';
import { container } from '../../../container';
import { CategoryController } from './category.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { categorySlugParamSchema, categoryProductsQuerySchema } from './category.validation';

const ctrl = container.resolve(CategoryController);

const router = Router();

router.get('/', asyncHandler(ctrl.getAll));

router.get('/tree', asyncHandler(ctrl.getTree));

router.get(
  '/:slug',
  validate(categorySlugParamSchema),
  asyncHandler(ctrl.getBySlug)
);

router.get(
  '/:slug/products',
  validate(categoryProductsQuerySchema),
  asyncHandler(ctrl.getProductsBySlug)
);

export { router as categoryStorefrontRoutes };
