import { Router } from 'express';
import { container } from '../../container';
import { AddressController } from './address.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import {
  createAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
} from './address.validation';

const ctrl = container.resolve(AddressController);

const router = Router();

router.use(authenticateCustomer);

router.get('/', asyncHandler(ctrl.list));

router.post(
  '/',
  validate(createAddressSchema),
  asyncHandler(ctrl.create)
);

router.patch(
  '/:id',
  validate(updateAddressSchema),
  asyncHandler(ctrl.update)
);

router.delete(
  '/:id',
  validate(addressIdParamSchema),
  asyncHandler(ctrl.delete)
);

export { router as addressRoutes };
