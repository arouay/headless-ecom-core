import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { BrandService } from './brand.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../../shared/utils/pagination';

@injectable()
export class BrandController {
  constructor(@inject(BrandService) private service: BrandService) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const isActive = req.query.is_active !== undefined
      ? req.query.is_active === 'true'
      : undefined;

    const { data, total } = await this.service.getAll({ ...pagination, is_active: isActive });
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getBySlug = async (req: Request, res: Response): Promise<void> => {
    const brand = await this.service.getBySlug(req.params.slug as string);
    sendSuccess(res, brand);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const brand = await this.service.getById(req.params.id as string);
    sendSuccess(res, brand);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const brand = await this.service.create(req.body);
    sendCreated(res, brand);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const brand = await this.service.update(req.params.id as string, req.body);
    sendSuccess(res, brand);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string);
    sendNoContent(res);
  };
}
