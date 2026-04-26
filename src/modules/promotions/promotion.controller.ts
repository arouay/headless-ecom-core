import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { PromotionService } from './promotion.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class PromotionController {
  constructor(@inject(PromotionService) private service: PromotionService) {}

  // ========================
  // Storefront
  // ========================

  getActivePromotions = async (_req: Request, res: Response): Promise<void> => {
    const promotions = await this.service.getActivePromotions();
    sendSuccess(res, promotions);
  };

  validateCoupon = async (req: Request, res: Response): Promise<void> => {
    const { code, subtotal } = req.body;
    const customerId = req.customer?.id;
    const result = await this.service.validateCoupon(code, customerId, subtotal);
    sendSuccess(res, result);
  };

  // ========================
  // Admin — Promotions
  // ========================

  listPromotions = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const filters: { is_active?: boolean; discount_type?: string; q?: string } = {};

    if (req.query.is_active !== undefined) {
      filters.is_active = req.query.is_active === 'true';
    }
    if (req.query.discount_type) {
      filters.discount_type = req.query.discount_type as string;
    }
    if (req.query.q) {
      filters.q = req.query.q as string;
    }

    const { data, total } = await this.service.listPromotions(filters, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getPromotionById = async (req: Request, res: Response): Promise<void> => {
    const promotion = await this.service.getPromotionById(req.params.id as string);
    sendSuccess(res, promotion);
  };

  createPromotion = async (req: Request, res: Response): Promise<void> => {
    const promotion = await this.service.createPromotion(req.body);
    sendCreated(res, promotion);
  };

  updatePromotion = async (req: Request, res: Response): Promise<void> => {
    const promotion = await this.service.updatePromotion(req.params.id as string, req.body);
    sendSuccess(res, promotion);
  };

  deletePromotion = async (req: Request, res: Response): Promise<void> => {
    await this.service.deletePromotion(req.params.id as string);
    sendNoContent(res);
  };

  // ========================
  // Admin — Rules
  // ========================

  getRules = async (req: Request, res: Response): Promise<void> => {
    const rules = await this.service.getRules(req.params.id as string);
    sendSuccess(res, rules);
  };

  createRule = async (req: Request, res: Response): Promise<void> => {
    const rule = await this.service.createRule(req.params.id as string, req.body);
    sendCreated(res, rule);
  };

  deleteRule = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteRule(req.params.id as string, req.params.ruleId as string);
    sendNoContent(res);
  };

  // ========================
  // Admin — Coupons
  // ========================

  listCoupons = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const { data, total } = await this.service.listCoupons(pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  createCoupon = async (req: Request, res: Response): Promise<void> => {
    const coupon = await this.service.createCoupon(req.body);
    sendCreated(res, coupon);
  };

  updateCoupon = async (req: Request, res: Response): Promise<void> => {
    const coupon = await this.service.updateCoupon(req.params.id as string, req.body);
    sendSuccess(res, coupon);
  };

  deleteCoupon = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteCoupon(req.params.id as string);
    sendNoContent(res);
  };
}
