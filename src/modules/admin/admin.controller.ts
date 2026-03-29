import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { AdminService } from './admin.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';
import type { AdminRole } from '../../shared/types/common';

@injectable()
export class AdminController {
  constructor(@inject(AdminService) private service: AdminService) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const role = req.query.role as AdminRole | undefined;
    const isActive = req.query.is_active !== undefined
      ? req.query.is_active === 'true'
      : undefined;

    const { data, total } = await this.service.getAll({ ...pagination, role, is_active: isActive });
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const admin = await this.service.getById(req.params.id as string);
    sendSuccess(res, admin);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const admin = await this.service.create(req.body);
    sendCreated(res, admin);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const requesterId = req.admin!.id;
    const admin = await this.service.update(req.params.id as string, req.body, requesterId);
    sendSuccess(res, admin);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const requesterId = req.admin!.id;
    await this.service.delete(req.params.id as string, requesterId);
    sendNoContent(res);
  };

  getDashboardStats = async (_req: Request, res: Response): Promise<void> => {
    const stats = await this.service.getDashboardStats();
    sendSuccess(res, stats);
  };
}
