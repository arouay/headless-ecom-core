import { Router } from 'express';
import { container } from '../../container';
import { MarketController } from './market.controller';
import { TaxRateController } from './tax-rate.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import { createMarketSchema, updateMarketSchema, deleteMarketSchema } from './market.validation';
import {
  listTaxRatesSchema,
  createTaxRateSchema,
  updateTaxRateSchema,
  deleteTaxRateSchema,
} from './tax-rate.validation';

const ctrl = container.resolve(MarketController);
const taxCtrl = container.resolve(TaxRateController);
const router = Router();

router.use(authorize('super_admin', 'admin'));

// --- Markets ---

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

// --- Tax Rates (sub-resource of market) ---

router.get(
  '/:marketId/tax-rates',
  validate(listTaxRatesSchema),
  asyncHandler((req, res) => taxCtrl.listByMarket(req, res)),
);

router.post(
  '/:marketId/tax-rates',
  validate(createTaxRateSchema),
  asyncHandler((req, res) => taxCtrl.create(req, res)),
);

router.patch(
  '/tax-rates/:id',
  validate(updateTaxRateSchema),
  asyncHandler((req, res) => taxCtrl.update(req, res)),
);

router.delete(
  '/tax-rates/:id',
  validate(deleteTaxRateSchema),
  asyncHandler((req, res) => taxCtrl.delete(req, res)),
);

export { router as marketAdminRoutes };
