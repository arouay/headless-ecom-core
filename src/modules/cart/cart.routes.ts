import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction } from 'express';
import { container } from '../../container';
import { CartController } from './cart.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { optionalAuthCustomer } from '../../shared/middleware/authenticate';
import { validate } from '../../shared/middleware/validate';
import { addItemSchema, updateItemSchema, removeItemSchema, applyCouponSchema } from './cart.validation';

const ctrl = container.resolve(CartController);
const router = Router();

// Middleware to ensure session ID exists
function ensureSessionId(req: Request, _res: Response, next: NextFunction): void {
  const sessionId = req.headers['x-session-id'] as string | undefined;
  req.sessionId = sessionId || uuidv4();
  next();
}

router.use(optionalAuthCustomer, ensureSessionId);

// POST / — get or create cart
router.post(
  '/',
  asyncHandler((req, res) => ctrl.getOrCreateCart(req, res)),
);

// GET / — get current cart
router.get(
  '/',
  asyncHandler((req, res) => ctrl.getCart(req, res)),
);

// POST /items — add item
router.post(
  '/items',
  validate(addItemSchema),
  asyncHandler((req, res) => ctrl.addItem(req, res)),
);

// PATCH /items/:itemId — update item quantity
router.patch(
  '/items/:itemId',
  validate(updateItemSchema),
  asyncHandler((req, res) => ctrl.updateItem(req, res)),
);

// DELETE /items/:itemId — remove item
router.delete(
  '/items/:itemId',
  validate(removeItemSchema),
  asyncHandler((req, res) => ctrl.removeItem(req, res)),
);

// POST /coupon — apply coupon
router.post(
  '/coupon',
  validate(applyCouponSchema),
  asyncHandler((req, res) => ctrl.applyCoupon(req, res)),
);

// DELETE /coupon — remove coupon
router.delete(
  '/coupon',
  asyncHandler((req, res) => ctrl.removeCoupon(req, res)),
);

export { router as cartRoutes };
