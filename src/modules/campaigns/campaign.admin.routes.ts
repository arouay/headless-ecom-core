import { Router } from 'express';
import { container } from '../../container';
import { CampaignController } from './campaign.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateAdmin } from '../../shared/middleware/authenticate';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createCampaignSchema,
  updateCampaignSchema,
  campaignIdSchema,
  campaignListSchema,
  addProductSchema,
  removeProductSchema,
} from './campaign.validation';

const ctrl = container.resolve(CampaignController);

const router = Router();

router.use(authenticateAdmin);
router.use(authorize('super_admin', 'admin', 'editor'));

router.get(
  '/',
  validate(campaignListSchema),
  asyncHandler(ctrl.listCampaigns)
);

router.post(
  '/',
  validate(createCampaignSchema),
  asyncHandler(ctrl.createCampaign)
);

router.patch(
  '/:id',
  validate(updateCampaignSchema),
  asyncHandler(ctrl.updateCampaign)
);

router.delete(
  '/:id',
  validate(campaignIdSchema),
  asyncHandler(ctrl.deleteCampaign)
);

// --- Campaign Products ---
router.post(
  '/:id/products',
  validate(addProductSchema),
  asyncHandler(ctrl.addProduct)
);

router.delete(
  '/:id/products/:productId',
  validate(removeProductSchema),
  asyncHandler(ctrl.removeProduct)
);

export { router as campaignAdminRoutes };
