import { Router } from 'express';
import { container } from '../../container';
import { WishlistController } from './wishlist.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authenticateCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import {
  createWishlistSchema,
  wishlistIdParamSchema,
  addWishlistItemSchema,
  removeWishlistItemSchema,
} from './wishlist.validation';

const ctrl = container.resolve(WishlistController);

const router = Router();

router.use(authenticateCustomer);

router.get('/', asyncHandler(ctrl.list));

router.post(
  '/',
  validate(createWishlistSchema),
  asyncHandler(ctrl.create)
);

router.get(
  '/:id',
  validate(wishlistIdParamSchema),
  asyncHandler(ctrl.getById)
);

router.delete(
  '/:id',
  validate(wishlistIdParamSchema),
  asyncHandler(ctrl.delete)
);

router.post(
  '/:id/items',
  validate(addWishlistItemSchema),
  asyncHandler(ctrl.addItem)
);

router.delete(
  '/:id/items/:itemId',
  validate(removeWishlistItemSchema),
  asyncHandler(ctrl.removeItem)
);

export { router as wishlistRoutes };
