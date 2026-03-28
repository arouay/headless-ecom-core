import { Router } from 'express';
import { container } from '../../../container';
import { BrandController } from './brand.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { brandSlugParamSchema } from './brand.validation';

const ctrl = container.resolve(BrandController);

const router = Router();

router.get('/', asyncHandler(ctrl.getAll));

router.get(
  '/:slug',
  validate(brandSlugParamSchema),
  asyncHandler(ctrl.getBySlug)
);

export { router as brandStorefrontRoutes };
