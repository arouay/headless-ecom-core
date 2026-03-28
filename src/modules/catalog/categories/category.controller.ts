import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { CategoryService } from './category.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../../shared/utils/pagination';

@injectable()
export class CategoryController {
  constructor(@inject(CategoryService) private service: CategoryService) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const parentId = req.query.parent_id as string | undefined;
    const isActive = req.query.is_active !== undefined
      ? req.query.is_active === 'true'
      : undefined;

    const { data, total } = await this.service.getAll({ ...pagination, parent_id: parentId, is_active: isActive });
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getBySlug = async (req: Request, res: Response): Promise<void> => {
    const category = await this.service.getBySlug(req.params.slug as string);
    sendSuccess(res, category);
  };

  getTree = async (_req: Request, res: Response): Promise<void> => {
    const tree = await this.service.getTree();
    sendSuccess(res, tree);
  };

  getProductsBySlug = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const { data, total } = await this.service.getProductsBySlug(req.params.slug as string, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const category = await this.service.getById(req.params.id as string);
    sendSuccess(res, category);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const category = await this.service.create(req.body);
    sendCreated(res, category);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const category = await this.service.update(req.params.id as string, req.body);
    sendSuccess(res, category);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string);
    sendNoContent(res);
  };
}
