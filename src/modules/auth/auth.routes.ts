import { Router } from 'express';
import { container } from '../../container';
import { AuthController } from './auth.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { validate } from '../../shared/middleware/validate';
import { authRateLimiter } from '../../shared/middleware/rateLimiter';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './auth.validation';

const ctrl = container.resolve(AuthController);

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  asyncHandler(ctrl.registerCustomer)
);

router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  asyncHandler(ctrl.loginCustomer)
);

router.post(
  '/refresh',
  validate(refreshTokenSchema),
  asyncHandler(ctrl.refreshCustomerToken)
);

router.post(
  '/logout',
  validate(refreshTokenSchema),
  asyncHandler(ctrl.logout)
);

router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(ctrl.forgotPassword)
);

router.post(
  '/reset-password',
  validate(resetPasswordSchema),
  asyncHandler(ctrl.resetPassword)
);

export { router as authStorefrontRoutes };
