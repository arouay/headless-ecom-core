import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { PricingService } from './pricing.service';
import { sendSuccess, sendPaginated, sendCreated, sendNoContent } from '../../shared/utils/response';
import { parsePagination } from '../../shared/utils/pagination';

@injectable()
export class PricingController {
  constructor(@inject(PricingService) private service: PricingService) {}

  // --- Pricebooks ---

  async listPricebooks(_req: Request, res: Response): Promise<void> {
    const pricebooks = await this.service.listPricebooks();
    sendSuccess(res, pricebooks);
  }

  async createPricebook(req: Request, res: Response): Promise<void> {
    const pricebook = await this.service.createPricebook(req.body);
    sendCreated(res, pricebook);
  }

  async updatePricebook(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const pricebook = await this.service.updatePricebook(id, req.body);
    sendSuccess(res, pricebook);
  }

  async deletePricebook(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    await this.service.deletePricebook(id);
    sendNoContent(res);
  }

  // --- Entries ---

  async listEntries(req: Request, res: Response): Promise<void> {
    const pricebookId = req.params.id as string;
    const pagination = parsePagination(req.query);
    const result = await this.service.listEntries(pricebookId, pagination);
    sendPaginated(res, result);
  }

  async createEntry(req: Request, res: Response): Promise<void> {
    const pricebookId = req.params.id as string;
    const entry = await this.service.createEntry(pricebookId, req.body);
    sendCreated(res, entry);
  }

  async updateEntry(req: Request, res: Response): Promise<void> {
    const pricebookId = req.params.id as string;
    const entryId = req.params.entryId as string;
    const entry = await this.service.updateEntry(pricebookId, entryId, req.body);
    sendSuccess(res, entry);
  }

  async deleteEntry(req: Request, res: Response): Promise<void> {
    const pricebookId = req.params.id as string;
    const entryId = req.params.entryId as string;
    await this.service.deleteEntry(pricebookId, entryId);
    sendNoContent(res);
  }
}
