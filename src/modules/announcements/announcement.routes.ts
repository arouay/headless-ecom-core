import { Router } from 'express';
import { container } from '../../container';
import { AnnouncementController } from './announcement.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';

const ctrl = container.resolve(AnnouncementController);
const router = Router();

// GET / — list active announcements for current market + language
router.get(
  '/',
  asyncHandler((req, res) => ctrl.listForStorefront(req, res)),
);

export { router as announcementStorefrontRoutes };
