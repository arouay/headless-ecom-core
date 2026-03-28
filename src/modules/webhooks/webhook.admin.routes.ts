import { Router } from 'express';
import { container } from '../../container';
import { WebhookController } from './webhook.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';
import { validate } from '../../shared/middleware/validate';
import {
  createEndpointSchema,
  updateEndpointSchema,
  endpointIdParamSchema,
  listEventsSchema,
} from './webhook.validation';

const ctrl = container.resolve(WebhookController);

const router = Router();

router.use(authorize('super_admin', 'admin'));

router.get('/', asyncHandler(ctrl.listEndpoints));

router.post(
  '/',
  validate(createEndpointSchema),
  asyncHandler(ctrl.createEndpoint)
);

router.patch(
  '/:id',
  validate(updateEndpointSchema),
  asyncHandler(ctrl.updateEndpoint)
);

router.delete(
  '/:id',
  validate(endpointIdParamSchema),
  asyncHandler(ctrl.deleteEndpoint)
);

router.get(
  '/:id/events',
  validate(listEventsSchema),
  asyncHandler(ctrl.listEvents)
);

router.post(
  '/:id/test',
  validate(endpointIdParamSchema),
  asyncHandler(ctrl.testEndpoint)
);

export { router as webhookAdminRoutes };
