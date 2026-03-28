import { Router } from 'express';
import { container } from '../../container';
import { CampaignController } from './campaign.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { campaignSlugSchema } from './campaign.validation';

const ctrl = container.resolve(CampaignController);

const router = Router();

// GET / — list active campaigns (public)
router.get('/', asyncHandler(ctrl.getActiveCampaigns));

// GET /:slug — campaign detail with products
router.get(
  '/:slug',
  validate(campaignSlugSchema),
  asyncHandler(ctrl.getCampaignBySlug)
);

export { router as campaignStorefrontRoutes };
