import { Router } from 'express';
import { container } from '../../../container';
import { ProductController } from './product.controller';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validate } from '../../../shared/middleware/validate';
import { authorize } from '../../../shared/middleware/authorize';
import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  adminProductListQuerySchema,
  createVariantSchema,
  updateVariantSchema,
  deleteVariantSchema,
  createImageSchema,
  updateImageSchema,
  deleteImageSchema,
} from './product.validation';

const ctrl = container.resolve(ProductController);

const router = Router();

router.use(authorize('super_admin', 'admin', 'editor'));

// Product CRUD
router.get('/', validate(adminProductListQuerySchema), asyncHandler(ctrl.adminList));

router.get('/:id', validate(productIdParamSchema), asyncHandler(ctrl.getById));

router.post('/', validate(createProductSchema), asyncHandler(ctrl.create));

router.patch('/:id', validate(updateProductSchema), asyncHandler(ctrl.update));

router.delete('/:id', validate(productIdParamSchema), asyncHandler(ctrl.delete));

// Variant management
router.post('/:id/variants', validate(createVariantSchema), asyncHandler(ctrl.addVariant));

router.patch('/:id/variants/:variantId', validate(updateVariantSchema), asyncHandler(ctrl.updateVariant));

router.delete('/:id/variants/:variantId', validate(deleteVariantSchema), asyncHandler(ctrl.deleteVariant));

// Image management
router.post('/:id/images', validate(createImageSchema), asyncHandler(ctrl.addImage));

router.patch('/:id/images/:imageId', validate(updateImageSchema), asyncHandler(ctrl.updateImage));

router.delete('/:id/images/:imageId', validate(deleteImageSchema), asyncHandler(ctrl.deleteImage));

export { router as productAdminRoutes };
