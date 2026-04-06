import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { MarketService } from './market.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class MarketController {
  constructor(@inject(MarketService) private service: MarketService) {}

  async listAll(_req: Request, res: Response): Promise<void> {
    const markets = await this.service.listAll();
    sendSuccess(res, markets);
  }

  async listActive(_req: Request, res: Response): Promise<void> {
    const markets = await this.service.listAll(true);
    sendSuccess(res, markets);
  }

  async getByCode(req: Request, res: Response): Promise<void> {
    const code = req.params.code as string;
    const market = await this.service.getByCode(code);
    sendSuccess(res, market);
  }

  async create(req: Request, res: Response): Promise<void> {
    const market = await this.service.create(req.body);
    sendCreated(res, market);
  }

  async update(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const market = await this.service.update(id, req.body);
    sendSuccess(res, market);
  }

  async delete(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    await this.service.delete(id);
    sendNoContent(res);
  }
}
