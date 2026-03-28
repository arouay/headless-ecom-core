import { Router } from 'express';
import { container } from '../../container';
import { PromotionController } from './promotion.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateAdmin } from '../../shared/middleware/authenticate';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createPromotionSchema,
  updatePromotionSchema,
  promotionIdSchema,
  adminListPromotionsSchema,
  createRuleSchema,
  deleteRuleSchema,
  createCouponSchema,
  updateCouponSchema,
  couponIdSchema,
  couponListSchema,
} from './promotion.validation';

const ctrl = container.resolve(PromotionController);

const router = Router();

router.use(authenticateAdmin);
router.use(authorize('super_admin', 'admin', 'editor'));

// --- Promotions ---
router.get(
  '/',
  validate(adminListPromotionsSchema),
  asyncHandler(ctrl.listPromotions)
);

router.post(
  '/',
  validate(createPromotionSchema),
  asyncHandler(ctrl.createPromotion)
);

router.get(
  '/:id',
  validate(promotionIdSchema),
  asyncHandler(ctrl.getPromotionById)
);

router.patch(
  '/:id',
  validate(updatePromotionSchema),
  asyncHandler(ctrl.updatePromotion)
);

router.delete(
  '/:id',
  validate(promotionIdSchema),
  asyncHandler(ctrl.deletePromotion)
);

// --- Rules ---
router.get(
  '/:id/rules',
  validate(promotionIdSchema),
  asyncHandler(ctrl.getRules)
);

router.post(
  '/:id/rules',
  validate(createRuleSchema),
  asyncHandler(ctrl.createRule)
);

router.delete(
  '/:id/rules/:ruleId',
  validate(deleteRuleSchema),
  asyncHandler(ctrl.deleteRule)
);

// --- Coupons ---
router.get(
  '/coupons',
  validate(couponListSchema),
  asyncHandler(ctrl.listCoupons)
);

router.post(
  '/coupons',
  validate(createCouponSchema),
  asyncHandler(ctrl.createCoupon)
);

router.patch(
  '/coupons/:id',
  validate(updateCouponSchema),
  asyncHandler(ctrl.updateCoupon)
);

router.delete(
  '/coupons/:id',
  validate(couponIdSchema),
  asyncHandler(ctrl.deleteCoupon)
);

export { router as promotionAdminRoutes };
