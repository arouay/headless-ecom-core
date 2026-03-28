import { Router } from 'express';
import { container } from '../../container';
import { PromotionController } from './promotion.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { validateCouponSchema } from './promotion.validation';

const ctrl = container.resolve(PromotionController);

const router = Router();

// GET / — list active promotions (public)
router.get('/', asyncHandler(ctrl.getActivePromotions));

// POST /validate — validate coupon code
router.post(
  '/validate',
  validate(validateCouponSchema),
  asyncHandler(ctrl.validateCoupon)
);

export { router as promotionStorefrontRoutes };
