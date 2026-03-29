import { Router } from 'express';
import { container } from '../../container';
import { InventoryController } from './inventory.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createLocationSchema,
  updateLocationSchema,
  createItemSchema,
  listItemsSchema,
  updateItemSchema,
  adjustStockSchema,
} from './inventory.validation';

const ctrl = container.resolve(InventoryController);
const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// --- Locations ---

// GET /locations — list locations
router.get(
  '/locations',
  asyncHandler((req, res) => ctrl.listLocations(req, res)),
);

// POST /locations — create location
router.post(
  '/locations',
  validate(createLocationSchema),
  asyncHandler((req, res) => ctrl.createLocation(req, res)),
);

// PATCH /locations/:id — update location
router.patch(
  '/locations/:id',
  validate(updateLocationSchema),
  asyncHandler((req, res) => ctrl.updateLocation(req, res)),
);

// --- Items ---

// POST /items — create item (assign variant to location)
router.post(
  '/items',
  validate(createItemSchema),
  asyncHandler((req, res) => ctrl.createItem(req, res)),
);

// GET /items — list items with filters
router.get(
  '/items',
  validate(listItemsSchema),
  asyncHandler((req, res) => ctrl.listItems(req, res)),
);

// PATCH /items/:id — update item
router.patch(
  '/items/:id',
  validate(updateItemSchema),
  asyncHandler((req, res) => ctrl.updateItem(req, res)),
);

// POST /items/:id/adjust — adjust stock
router.post(
  '/items/:id/adjust',
  validate(adjustStockSchema),
  asyncHandler((req, res) => ctrl.adjustStock(req, res)),
);

export { router as inventoryAdminRoutes };
