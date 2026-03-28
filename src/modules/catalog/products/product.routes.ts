import { Router } from 'express';
import { container } from '../../../container';
import { ProductController } from './product.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { productSearchQuerySchema, productSlugParamSchema } from './product.validation';

const ctrl = container.resolve(ProductController);

const router = Router();

router.get(
  '/',
  validate(productSearchQuerySchema),
  asyncHandler(ctrl.search)
);

router.get(
  '/:slug',
  validate(productSlugParamSchema),
  asyncHandler(ctrl.getBySlug)
);

router.get(
  '/:slug/variants',
  validate(productSlugParamSchema),
  asyncHandler(ctrl.getVariantsBySlug)
);

router.get(
  '/:slug/reviews',
  validate(productSlugParamSchema),
  asyncHandler(ctrl.getReviewsBySlug)
);

export { router as productStorefrontRoutes };
