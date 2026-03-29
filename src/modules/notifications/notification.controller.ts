import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { NotificationService } from './notification.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class NotificationController {
  constructor(@inject(NotificationService) private service: NotificationService) {}

  // --- Templates ---

  listTemplates = async (_req: Request, res: Response): Promise<void> => {
    const templates = await this.service.listTemplates();
    sendSuccess(res, templates);
  };

  createTemplate = async (req: Request, res: Response): Promise<void> => {
    const template = await this.service.createTemplate(req.body);
    sendCreated(res, template);
  };

  updateTemplate = async (req: Request, res: Response): Promise<void> => {
    const template = await this.service.updateTemplate(req.params.id as string, req.body);
    sendSuccess(res, template);
  };

  // --- Notifications ---

  listNotifications = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const filters = {
      customerId: req.query.customer_id as string | undefined,
      status: req.query.status as string | undefined,
      channel: req.query.channel as string | undefined,
    };
    const { data, total } = await this.service.listNotifications(filters, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };
}
