import { Router } from 'express';
import { container } from '../../container';
import { MarketController } from './market.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import { createMarketSchema, updateMarketSchema, deleteMarketSchema } from './market.validation';

const ctrl = container.resolve(MarketController);
const router = Router();

router.use(authorize('super_admin', 'admin'));

router.get(
  '/',
  asyncHandler((req, res) => ctrl.listAll(req, res)),
);

router.post(
  '/',
  validate(createMarketSchema),
  asyncHandler((req, res) => ctrl.create(req, res)),
);

router.patch(
  '/:id',
  validate(updateMarketSchema),
  asyncHandler((req, res) => ctrl.update(req, res)),
);

router.delete(
  '/:id',
  validate(deleteMarketSchema),
  asyncHandler((req, res) => ctrl.delete(req, res)),
);

export { router as marketAdminRoutes };
