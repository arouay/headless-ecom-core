import { Router } from 'express';
import { container } from '../../container';
import { PricingController } from './pricing.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  listPricebooksSchema,
  createPricebookSchema,
  updatePricebookSchema,
  deletePricebookSchema,
  listEntriesSchema,
  createEntrySchema,
  updateEntrySchema,
  deleteEntrySchema,
} from './pricing.validation';

const ctrl = container.resolve(PricingController);
const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// --- Pricebooks ---

// GET / — list pricebooks
router.get(
  '/',
  asyncHandler((req, res) => ctrl.listPricebooks(req, res)),
);

// POST / — create pricebook
router.post(
  '/',
  validate(createPricebookSchema),
  asyncHandler((req, res) => ctrl.createPricebook(req, res)),
);

// PATCH /:id — update pricebook
router.patch(
  '/:id',
  validate(updatePricebookSchema),
  asyncHandler((req, res) => ctrl.updatePricebook(req, res)),
);

// DELETE /:id — delete pricebook
router.delete(
  '/:id',
  validate(deletePricebookSchema),
  asyncHandler((req, res) => ctrl.deletePricebook(req, res)),
);

// --- Entries ---

// GET /:id/entries — list entries
router.get(
  '/:id/entries',
  validate(listEntriesSchema),
  asyncHandler((req, res) => ctrl.listEntries(req, res)),
);

// POST /:id/entries — create entry
router.post(
  '/:id/entries',
  validate(createEntrySchema),
  asyncHandler((req, res) => ctrl.createEntry(req, res)),
);

// PATCH /:id/entries/:entryId — update entry
router.patch(
  '/:id/entries/:entryId',
  validate(updateEntrySchema),
  asyncHandler((req, res) => ctrl.updateEntry(req, res)),
);

// DELETE /:id/entries/:entryId — delete entry
router.delete(
  '/:id/entries/:entryId',
  validate(deleteEntrySchema),
  asyncHandler((req, res) => ctrl.deleteEntry(req, res)),
);

export { router as pricingAdminRoutes };
