import { Router } from 'express';
import { container } from '../../container';
import { NotificationController } from './notification.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createTemplateSchema,
  updateTemplateSchema,
  templateIdParamSchema,
  listNotificationsSchema,
} from './notification.validation';

const ctrl = container.resolve(NotificationController);

const router = Router();

router.use(authorize('super_admin', 'admin'));

// Templates
router.get('/templates', asyncHandler(ctrl.listTemplates));

router.post(
  '/templates',
  validate(createTemplateSchema),
  asyncHandler(ctrl.createTemplate)
);

router.patch(
  '/templates/:id',
  validate(updateTemplateSchema),
  asyncHandler(ctrl.updateTemplate)
);

// Notifications
router.get(
  '/',
  validate(listNotificationsSchema),
  asyncHandler(ctrl.listNotifications)
);

export { router as notificationAdminRoutes };
