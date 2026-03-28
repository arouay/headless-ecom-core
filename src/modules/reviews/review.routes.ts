import { Router } from 'express';
import { container } from '../../container';
import { ReviewController } from './review.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import {
  createReviewSchema,
  updateReviewSchema,
  reviewIdParamSchema,
  productReviewsParamSchema,
} from './review.validation';

const ctrl = container.resolve(ReviewController);

const router = Router();

// Public routes
router.get(
  '/products/:productId',
  validate(productReviewsParamSchema),
  asyncHandler(ctrl.getByProduct)
);

router.get(
  '/products/:productId/summary',
  validate(productReviewsParamSchema),
  asyncHandler(ctrl.getSummary)
);

// Authenticated routes
router.post(
  '/',
  authenticateCustomer,
  validate(createReviewSchema),
  asyncHandler(ctrl.create)
);

router.patch(
  '/:id',
  authenticateCustomer,
  validate(updateReviewSchema),
  asyncHandler(ctrl.update)
);

router.delete(
  '/:id',
  authenticateCustomer,
  validate(reviewIdParamSchema),
  asyncHandler(ctrl.delete)
);

export { router as reviewStorefrontRoutes };
