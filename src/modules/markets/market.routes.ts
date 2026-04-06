import { Router } from 'express';
import { container } from '../../container';
import { MarketController } from './market.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';

const ctrl = container.resolve(MarketController);
const router = Router();

// GET / — list active markets (for storefront market selector)
router.get(
  '/',
  asyncHandler((req, res) => ctrl.listActive(req, res)),
);

// GET /:code — get market details by code
router.get(
  '/:code',
  asyncHandler((req, res) => ctrl.getByCode(req, res)),
);

export { router as marketStorefrontRoutes };
