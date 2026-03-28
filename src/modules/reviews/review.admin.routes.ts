import { Router } from 'express';
import { container } from '../../container';
import { ReviewController } from './review.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  adminListReviewsSchema,
  moderateReviewSchema,
  reviewIdParamSchema,
} from './review.validation';

const ctrl = container.resolve(ReviewController);

const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

router.get(
  '/',
  validate(adminListReviewsSchema),
  asyncHandler(ctrl.adminList)
);

router.patch(
  '/:id',
  validate(moderateReviewSchema),
  asyncHandler(ctrl.moderate)
);

router.delete(
  '/:id',
  validate(reviewIdParamSchema),
  asyncHandler(ctrl.adminDelete)
);

export { router as reviewAdminRoutes };
