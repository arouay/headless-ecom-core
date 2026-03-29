import { Router } from 'express';
import { container } from '../../container';
import { ShippingController } from './shipping.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  listShipmentsSchema,
  createShipmentSchema,
  updateShipmentSchema,
  createZoneSchema,
  updateZoneSchema,
  getRatesByZoneSchema,
  createRateSchema,
  updateRateSchema,
  deleteRateSchema,
} from './shipping.validation';

const ctrl = container.resolve(ShippingController);
const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// --- Shipments ---

// GET / — list shipments
router.get(
  '/',
  validate(listShipmentsSchema),
  asyncHandler((req, res) => ctrl.listShipments(req, res)),
);

// POST / — create shipment
router.post(
  '/',
  validate(createShipmentSchema),
  asyncHandler((req, res) => ctrl.createShipment(req, res)),
);

// PATCH /:id — update shipment
router.patch(
  '/:id',
  validate(updateShipmentSchema),
  asyncHandler((req, res) => ctrl.updateShipment(req, res)),
);

// --- Zones ---

// GET /zones — list zones
router.get(
  '/zones',
  asyncHandler((req, res) => ctrl.listZones(req, res)),
);

// POST /zones — create zone
router.post(
  '/zones',
  validate(createZoneSchema),
  asyncHandler((req, res) => ctrl.createZone(req, res)),
);

// PATCH /zones/:id — update zone
router.patch(
  '/zones/:id',
  validate(updateZoneSchema),
  asyncHandler((req, res) => ctrl.updateZone(req, res)),
);

// --- Rates ---

// GET /zones/:zoneId/rates — list rates for zone
router.get(
  '/zones/:zoneId/rates',
  validate(getRatesByZoneSchema),
  asyncHandler((req, res) => ctrl.listRates(req, res)),
);

// POST /zones/:zoneId/rates — create rate for zone
router.post(
  '/zones/:zoneId/rates',
  validate(createRateSchema),
  asyncHandler((req, res) => ctrl.createRate(req, res)),
);

// PATCH /rates/:id — update rate
router.patch(
  '/rates/:id',
  validate(updateRateSchema),
  asyncHandler((req, res) => ctrl.updateRate(req, res)),
);

// DELETE /rates/:id — delete rate
router.delete(
  '/rates/:id',
  validate(deleteRateSchema),
  asyncHandler((req, res) => ctrl.deleteRate(req, res)),
);

export { router as shippingAdminRoutes };
