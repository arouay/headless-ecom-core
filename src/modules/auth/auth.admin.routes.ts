import { Router } from 'express';
import { container } from '../../container';
import { AuthController } from './auth.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { authRateLimiter } from '../../shared/middleware/rateLimiter';
import { loginSchema, refreshTokenSchema } from './auth.validation';

const ctrl = container.resolve(AuthController);

const router = Router();

router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  asyncHandler(ctrl.loginAdmin)
);

router.post(
  '/refresh',
  validate(refreshTokenSchema),
  asyncHandler(ctrl.refreshAdminToken)
);

router.post(
  '/logout',
  validate(refreshTokenSchema),
  asyncHandler(ctrl.logout)
);

export { router as authAdminRoutes };
