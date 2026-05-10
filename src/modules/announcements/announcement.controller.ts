import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { AnnouncementService } from './announcement.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class AnnouncementController {
  constructor(@inject(AnnouncementService) private service: AnnouncementService) {}

  // --- Storefront (public) ---

  async listForStorefront(req: Request, res: Response): Promise<void> {
    const marketId = req.market?.id ?? null;
    const language = (req.query.language as string | undefined) ?? null;
    const announcements = await this.service.listActiveFor(marketId, language);
    sendSuccess(res, announcements);
  }

  // --- Admin ---

  async listAll(_req: Request, res: Response): Promise<void> {
    const announcements = await this.service.listAll();
    sendSuccess(res, announcements);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const announcement = await this.service.getById(id);
    sendSuccess(res, announcement);
  }

  async create(req: Request, res: Response): Promise<void> {
    const announcement = await this.service.create(req.body);
    sendCreated(res, announcement);
  }

  async update(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const announcement = await this.service.update(id, req.body);
    sendSuccess(res, announcement);
  }

  async delete(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    await this.service.delete(id);
    sendNoContent(res);
  }
}
