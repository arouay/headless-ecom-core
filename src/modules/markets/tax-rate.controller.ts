import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { TaxRateService } from './tax-rate.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class TaxRateController {
  constructor(@inject(TaxRateService) private service: TaxRateService) {}

  async listByMarket(req: Request, res: Response): Promise<void> {
    const marketId = req.params.marketId as string;
    const rates = await this.service.listByMarket(marketId);
    sendSuccess(res, rates);
  }

  async create(req: Request, res: Response): Promise<void> {
    const marketId = req.params.marketId as string;
    const rate = await this.service.create({ ...req.body, market_id: marketId });
    sendCreated(res, rate);
  }

  async update(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const rate = await this.service.update(id, req.body);
    sendSuccess(res, rate);
  }

  async delete(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    await this.service.delete(id);
    sendNoContent(res);
  }
}
