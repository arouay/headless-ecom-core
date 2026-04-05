import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { ProductService } from './product.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../../shared/utils/pagination';
import type { ProductSearchParams } from './product.model';

@injectable()
export class ProductController {
  constructor(@inject(ProductService) private service: ProductService) {}

  search = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const params: ProductSearchParams = {
      q: req.query.q as string | undefined,
      category: req.query.category as string | undefined,
      brand: req.query.brand as string | undefined,
      min_price: req.query.min_price ? parseFloat(req.query.min_price as string) : undefined,
      max_price: req.query.max_price ? parseFloat(req.query.max_price as string) : undefined,
      sort: req.query.sort as string | undefined,
      ...pagination,
    };

    const { data, total } = await this.service.search(params);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getBySlug = async (req: Request, res: Response): Promise<void> => {
    const product = await this.service.getBySlug(req.params.slug as string);
    sendSuccess(res, product);
  };

  getVariantsBySlug = async (req: Request, res: Response): Promise<void> => {
    const variants = await this.service.getVariantsBySlug(req.params.slug as string);
    sendSuccess(res, variants);
  };

  getReviewsBySlug = async (_req: Request, res: Response): Promise<void> => {
    // Stub - will be implemented in reviews module
    sendSuccess(res, { reviews: [], summary: { average: 0, count: 0 } });
  };

  // Admin operations
  adminList = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const params: ProductSearchParams = {
      q: req.query.q as string | undefined,
      category: req.query.category as string | undefined,
      brand: req.query.brand as string | undefined,
      status: req.query.status as 'draft' | 'active' | 'archived' | undefined,
      is_featured: req.query.is_featured !== undefined ? req.query.is_featured === 'true' : undefined,
      min_price: req.query.min_price ? parseFloat(req.query.min_price as string) : undefined,
      max_price: req.query.max_price ? parseFloat(req.query.max_price as string) : undefined,
      sort: req.query.sort as string | undefined,
      ...pagination,
    };

    const { data, total } = await this.service.findAll(params);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const product = await this.service.getById(req.params.id as string);
    sendSuccess(res, product);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const product = await this.service.create(req.body);
    sendCreated(res, product);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const product = await this.service.update(req.params.id as string, req.body);
    sendSuccess(res, product);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string);
    sendNoContent(res);
  };

  addVariant = async (req: Request, res: Response): Promise<void> => {
    const variant = await this.service.addVariant(req.params.id as string, req.body);
    sendCreated(res, variant);
  };

  updateVariant = async (req: Request, res: Response): Promise<void> => {
    const variant = await this.service.updateVariant(req.params.id as string, req.params.variantId as string, req.body);
    sendSuccess(res, variant);
  };

  deleteVariant = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteVariant(req.params.id as string, req.params.variantId as string);
    sendNoContent(res);
  };

  addImage = async (req: Request, res: Response): Promise<void> => {
    const image = await this.service.addImage(req.params.id as string, req.body);
    sendCreated(res, image);
  };

  updateImage = async (req: Request, res: Response): Promise<void> => {
    const image = await this.service.updateImage(req.params.id as string, req.params.imageId as string, req.body);
    sendSuccess(res, image);
  };

  deleteImage = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteImage(req.params.id as string, req.params.imageId as string);
    sendNoContent(res);
  };
}
