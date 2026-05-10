import { Router } from 'express';
import { container } from '../../container';
import { AnnouncementController } from './announcement.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  deleteAnnouncementSchema,
} from './announcement.validation';

const ctrl = container.resolve(AnnouncementController);
const router = Router();

router.use(authorize('super_admin', 'admin'));

router.get(
  '/',
  asyncHandler((req, res) => ctrl.listAll(req, res)),
);

router.get(
  '/:id',
  asyncHandler((req, res) => ctrl.getById(req, res)),
);

router.post(
  '/',
  validate(createAnnouncementSchema),
  asyncHandler((req, res) => ctrl.create(req, res)),
);

router.patch(
  '/:id',
  validate(updateAnnouncementSchema),
  asyncHandler((req, res) => ctrl.update(req, res)),
);

router.delete(
  '/:id',
  validate(deleteAnnouncementSchema),
  asyncHandler((req, res) => ctrl.delete(req, res)),
);

export { router as announcementAdminRoutes };
