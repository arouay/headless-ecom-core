import { Router } from 'express';
import { container } from '../../container';
import { AdminController } from './admin.controller';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { authorize } from '../../shared/middleware/authorize';

const ctrl = container.resolve(AdminController);

const router = Router();

router.use(authorize('super_admin', 'admin'));

router.get(
  '/',
  asyncHandler(ctrl.getDashboardStats)
);

export { router as dashboardAdminRoutes };
