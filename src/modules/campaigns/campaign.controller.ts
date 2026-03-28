import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { CampaignService } from './campaign.service';
import {
  sendSuccess,
  sendCreated,
  sendNoContent,
  sendPaginated,
} from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class CampaignController {
  constructor(@inject(CampaignService) private service: CampaignService) {}

  // ========================
  // Storefront
  // ========================

  getActiveCampaigns = async (_req: Request, res: Response): Promise<void> => {
    const campaigns = await this.service.getActiveCampaigns();
    sendSuccess(res, campaigns);
  };

  getCampaignBySlug = async (req: Request, res: Response): Promise<void> => {
    const campaign = await this.service.getCampaignBySlug(req.params.slug as string);
    sendSuccess(res, campaign);
  };

  // ========================
  // Admin
  // ========================

  listCampaigns = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const filters: { is_active?: boolean; q?: string } = {};

    if (req.query.is_active !== undefined) {
      filters.is_active = req.query.is_active === 'true';
    }
    if (req.query.q) {
      filters.q = req.query.q as string;
    }

    const { data, total } = await this.service.listCampaigns(filters, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getCampaignById = async (req: Request, res: Response): Promise<void> => {
    const campaign = await this.service.getCampaignById(req.params.id as string);
    sendSuccess(res, campaign);
  };

  createCampaign = async (req: Request, res: Response): Promise<void> => {
    const campaign = await this.service.createCampaign(req.body);
    sendCreated(res, campaign);
  };

  updateCampaign = async (req: Request, res: Response): Promise<void> => {
    const campaign = await this.service.updateCampaign(req.params.id as string, req.body);
    sendSuccess(res, campaign);
  };

  deleteCampaign = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteCampaign(req.params.id as string);
    sendNoContent(res);
  };

  addProduct = async (req: Request, res: Response): Promise<void> => {
    const { product_id, sort_order } = req.body;
    const result = await this.service.addProduct(req.params.id as string, product_id, sort_order);
    sendCreated(res, result);
  };

  removeProduct = async (req: Request, res: Response): Promise<void> => {
    await this.service.removeProduct(req.params.id as string, req.params.productId as string);
    sendNoContent(res);
  };
}
