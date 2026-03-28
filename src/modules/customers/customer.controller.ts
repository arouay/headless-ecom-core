import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { CustomerService } from './customer.service';
import {
  sendSuccess,
  sendNoContent,
  sendPaginated,
} from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class CustomerController {
  constructor(@inject(CustomerService) private service: CustomerService) {}

  // ========================
  // Storefront (authenticated customer)
  // ========================

  getProfile = async (req: Request, res: Response): Promise<void> => {
    const profile = await this.service.getProfile(req.customer!.id);
    sendSuccess(res, profile);
  };

  updateProfile = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.service.updateProfile(req.customer!.id, req.body);
    sendSuccess(res, updated);
  };

  changePassword = async (req: Request, res: Response): Promise<void> => {
    await this.service.changePassword(req.customer!.id, req.body);
    sendSuccess(res, { message: 'Password changed successfully' });
  };

  // ========================
  // Admin
  // ========================

  listCustomers = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const filters: { q?: string; isActive?: boolean } = {};

    if (req.query.q) {
      filters.q = req.query.q as string;
    }
    if (req.query.is_active !== undefined) {
      filters.isActive = req.query.is_active === 'true';
    }

    const { data, total } = await this.service.listAll(filters, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  adminGetById = async (req: Request, res: Response): Promise<void> => {
    const profile = await this.service.adminGetById(req.params.id as string);
    sendSuccess(res, profile);
  };

  adminUpdate = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.service.adminUpdate(req.params.id as string, req.body);
    sendSuccess(res, updated);
  };
}
